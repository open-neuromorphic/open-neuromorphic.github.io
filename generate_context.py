#!/usr/bin/env python3
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import fnmatch
import glob
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
USAGE_LOG_REL = "tmp/context_usage.jsonl"

EXCLUDE_DIRS = {
    ".git", ".cache", "node_modules", "public", "resources", "tmp",
    "__pycache__", ".idea", ".vscode", "venv", ".venv",
}
PLUGIN_MAP_PATHS = ("assets/plugins", "static/plugins")
MEDIA_MAP_PATHS = ("assets/images", "static/images", "static/assets", "static/fonts")
PLUGIN_CODE_EXTENSIONS = {".js", ".mjs", ".cjs", ".ts", ".css", ".scss"}
MEDIA_LIST_LIMIT = 25

EXCLUDE_FILES = {
    ".DS_Store", "hugo_stats.json", ".hugo_build.lock",
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    "content_tagging_sheet.csv", "ai_context.md",
    "LICENSE", "CODE_OF_CONDUCT.md", "CONTRIBUTING.md",
    "readme.md", "CONTRIBUTING-Staging.MD", "theme.toml",
    "flake.nix", "flake.lock", ".markdownlint.json",
    ".prettierrc", ".jshintrc",
}
SENSITIVE_EXTENSIONS = {".pem", ".key", ".p12", ".pfx"}
EXCLUDE_BUNDLE_PATHS = {
    "generate_context.py",
    "scripts/extract_transcripts.py",
    "scripts/prep_rebuild_contnet.py",
}
EXCLUDE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".pdf", ".mp4", ".lock",
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
}
LAYOUT_EXTENSIONS = {
    ".html", ".md", ".toml", ".yaml", ".yml", ".json", ".js", ".ts",
    ".scss", ".css", ".xml", ".mod", ".template", ".cjs", ".mjs",
}
SCRIPTING_EXTENSIONS = {".py", ".sh"}
SAMPLED_CACHE_JSON_FILES = {
    "data/fetched_issues.json": 2,
    "data/github_stars.json": 5,
    "data/site_graph.json": 2,
}
SAMPLING_DIRS = [
    "content/blog",
    "content/contributors",
    "content/ecosystem/directory",
    "content/neuromorphic-computing/community-resources",
    "content/neuromorphic-computing/hacking-hours",
    "content/neuromorphic-computing/hardware",
    "content/neuromorphic-computing/initiatives",
    "content/neuromorphic-computing/research/papers",
    "content/neuromorphic-computing/software",
    "content/neuromorphic-computing/student-talks",
    "content/volunteer-opportunities",
    "content/workshops",
]

PRESET_ALIASES = {
    "feature": "site",
    "core": "site",
    "redesign": "site",
    "bulk-content": "data",
}
PRESET_RULES = {
    "site": {
        "files": {
            "ARCHITECTURE.md", "hugo.toml", "go.mod", "package.json",
            "postcss.config.js", "tailwind.config.js", ".puppeteerrc.cjs",
        },
        "prefixes": (
            "layouts/", "archetypes/", "assets/scss/", "assets/js/", "assets/og-template/",
            "config/_default/", "data/", "i18n/", "scripts/", ".github/", "content/",
        ),
        "default_sample_limit": 2,
        "content_mode": "compact",
    },
    "ui": {
        "files": {
            "ARCHITECTURE.md", "hugo.toml", "postcss.config.js", "tailwind.config.js",
        },
        "prefixes": (
            "layouts/", "assets/scss/", "assets/js/", "config/_default/", "data/", "i18n/",
        ),
        "default_sample_limit": 0,
        "content_mode": "none",
    },
    "data": {
        "files": {"ARCHITECTURE.md", "hugo.toml"},
        "prefixes": (
            "archetypes/", "config/_default/", "data/", "scripts/", ".github/ISSUE_TEMPLATE/",
            "layouts/_partials/logic/", "layouts/_partials/helpers/",
            "layouts/_partials/structured-markup/", "content/",
        ),
        "default_sample_limit": 0,
        "content_mode": "parsed",
    },
    "meta": {
        "files": {
            "generate_context.py", "ARCHITECTURE.md", ".gitignore", "hugo.toml",
            "package.json", "postcss.config.js", "tailwind.config.js",
            "config/_default/params.toml",
        },
        "prefixes": (".github/", "scripts/"),
        "default_sample_limit": 0,
        "content_mode": "none",
    },
}

LEGACY_FM_KEYS = ("active_contributors", "program_lead", "author_label", "legacy")
OPTIONAL_FM_KEYS = [
    "date_end", "last_active_year", "stewardship_target", "profile_badge", "featured_items",
    "hide_avatar", "hide_from_directory", "pronouns", "highlight_quote",
    "secondary_categories", "official_gcal", "upcoming_url", "speaker_slides",
    "speaker_notebook", "speaker_code", "speaker_paper", "math", "canonical", "meta_title",
]
HUGO_BUILTIN_FM_KEYS = {
    "title", "linkTitle", "description", "date", "lastmod", "publishDate", "expiryDate",
    "draft", "aliases", "url", "slug", "weight", "cascade", "layout", "type", "sitemap",
    "tags", "categories", "outputs", "keywords", "summary", "headless", "build",
}
LOW_CARD_ENUM_KEYS = (
    "status", "type", "layout", "org_type", "region", "resource_type",
    "content_source", "collaboration_network.status", "product.chip_type", "draft",
)

OG_GENERATED_RE = re.compile(r"(?:^og-image|-og)-(16x9|4x3|1x1|portrait)\.jpe?g$", re.IGNORECASE)
GOOGLE_VERIFY_RE = re.compile(r"^static/google[0-9a-f]+\.html$", re.IGNORECASE)
BUNDLE_FILE_RE = re.compile(r"^onm_website_hugo_.*_bundle.*\.(?:txt|json|md)$", re.IGNORECASE)
SHORTCODE_RE = re.compile(r"\{\{<[\s\S]*?>\}\}|\{\{%[\s\S]*?%\}\}")
SHORTCODE_NAME_RE = re.compile(r"\{\{[<%]-?\s*(?!/)([a-zA-Z0-9_-]+)(?=[\s>%/-])")
PAIRED_SHORTCODE_RE = re.compile(
    r"(\{\{<\s*([a-zA-Z0-9_-]+)\b[\s\S]*?>\}\})([\s\S]*?)(\{\{<\s*/\2\s*>\}\})"
    r"|(\{\{%\s*([a-zA-Z0-9_-]+)\b[\s\S]*?%\}\})([\s\S]*?)(\{\{%\s*/\6\s*%\}\})"
)
HEADING_RE = re.compile(r"^[ ]{0,3}#{1,6}[ \t]+\S")
MD_IMAGE_RE = re.compile(r"!\[[^\]]*\]\([^)]+\)")
MD_LINK_RE = re.compile(r"(?<!!)\[[^\]]+\]\(([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\)")
HUGO_REF_RE = re.compile(r'\{\{[<%]\s*rel?ref\s+(?:path\s*=\s*)?["\']([^"\']+)["\']')
HTML_HREF_RE = re.compile(r'<a\b[^>]*\bhref\s*=\s*["\']([^"\']+)["\']', re.IGNORECASE)
HTML_EMBED_RE = re.compile(r"<(?:img|video|iframe|figure|figcaption|source)\b[^>]*>", re.IGNORECASE)
USED_ICON_RE = re.compile(r"-\s*\{\s*style:\s*([a-z0-9_-]+)\s*,\s*name:\s*([a-z0-9_-]+)\s*\}")
FA_CLASS_RE = re.compile(r"\bfa-(solid|regular|brands)\s+fa-([a-z0-9-]+)|\bfa([srb])\s+fa-([a-z0-9-]+)")
SCSS_CLASS_RE = re.compile(r"\.([a-zA-Z_][a-zA-Z0-9_-]*)")
PARTIAL_CALL_RE = re.compile(r'\b(partialCached|partial)\s+"([^"]+)"')
SCSS_IMPORT_RE = re.compile(r'@import\s+"([^"]+)"')
RES_GET_RE = re.compile(r'resources\.Get\s+"([^"]+)"')
PAGE_SCRIPT_RE = re.compile(r'helpers/page-script\.html"\s+"([^"]+)"')
RECENT_COMMIT_FILES_CAP = 10

STACK_HEADER = (
    "STACK: Hugo (Extended v0.163+, v0.146+ layout structure: layouts/_partials, "
    "layouts/_shortcodes, layouts/_markup, root layouts/) + TailwindCSS + layered SCSS "
    "(`assets/scss/`). Templates: Go HTML. Content: Markdown+YAML frontmatter "
    "(contributor slugs + ISO 8601 start_datetime/end_datetime). Data: TOML/JSON. "
    "Automation: Node.js + Python 3."
)
HUGO_INVARIANTS = """- Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
- Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` (never `relLangURL`).
- Business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) with strict `INPUT CONTRACT` headers on every `layouts/_partials/` file.
- Register Font Awesome SVG icons in `data/used_icons.yml` and place component CSS in `@layer components` inside `assets/scss/`.
- No decorative comment blocks (`// ---` or `{{/* ---`)."""

CODE_DIRECTIVE = f"""# SYSTEM PROMPT & CONTEXT (SITE / CODE MODE)

{STACK_HEADER}

RULES:
1. Deliver edits as one copy-pasteable bash command chained with `&&` (no bare `set -e`, no prose edits, no hand-written diffs).
2. Delivery format:
   - Targeted edits: one compact `python3 - <<'__PATCH_EOF__'` block (<30 KB, 1-4 line anchors, <200-col lines) asserting `count == 1` per anchor before writing.
   - New files, small files (<80 lines), or heavy rewrites (>50% changed): `cat <<'__HUGO_FILE_EOF__' > path` (with `mkdir -p` as needed) chained with `&&`.
   - Bulk content/front-matter migrations: Python 3 stdlib script (dry-run default, `--apply` to write).
   - Never overwrite an excerpted (`compact`/`sampled`/`parsed`) file wholesale without requesting the full file first.
3. Hugo invariants:
{HUGO_INVARIANTS}
4. Always include verification commands (`npm run normalize`, `npm run validate`, `npm run build-graph:check`, `HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`) and end with a commit message stating WHY and GOAL."""

SPEC_DIRECTIVE = f"""# SYSTEM PROMPT & CONTEXT (AGENT HANDOFF / SPEC MODE)

{STACK_HEADER}

RULES:
1. Purpose: Design, audit, or plan refactors here before handing implementation off to Antigravity (direct filesystem, Hugo build, git worktrees, and Chrome DevTools access).
2. Do NOT emit giant bash heredoc scripts, full-file dumps, or commit messages unless explicitly asked. Output:
   - Exact affected file paths, partial `INPUT CONTRACT` signatures, and frontmatter schema diffs.
   - Edge cases (dark/light mode, `partialCached` keys, `data/used_icons.yml`, caching, explicit DO NOT TOUCH boundaries).
   - Verification checklist (`npm run normalize`, `npm run validate`, `npm run build-graph:check`, `HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`, dark/light visual QA).
3. Hugo invariants:
{HUGO_INVARIANTS}"""

DATA_DIRECTIVE = f"""# SYSTEM PROMPT & CONTEXT (DATA / KNOWLEDGE GRAPH MODE)

{STACK_HEADER}

RULES:
1. Purpose: Knowledge-graph research, validation triage, PR preparation for hardware/software entries, and bulk frontmatter migrations.
2. Editorial & ownership guardrails:
   - **No inferred institutional ownership:** Never assign `organization` / `org_slug` to an individual-maintained software repo unless explicitly declared by the project itself.
   - Output contributor/org enrichment (e.g., ORCID, affiliation, `bio_summary`, `expertise`) as structured **candidate tables** with public source URLs and confidence notes for Antigravity reconciliation against local governance/glossary records before mutating files.
   - Cite papers with inline Markdown footnotes (`[^authorYear]`) + DOIs/arXiv links (never invent DOIs); avoid em-dashes in drafted prose.
3. For deterministic repo-wide edits, provide a Python 3 stdlib migration script (dry-run by default, `--apply` to write)."""

META_DIRECTIVE = f"""# SYSTEM PROMPT & CONTEXT (META / BUNDLER & CI MODE)

{STACK_HEADER}

RULES:
1. Purpose: Audit and evolve `generate_context.py`, CI workflows, validation scripts, bundle budgets, and dead-code/perf hygiene.
2. Use `repo_manifest` to materialize a synthetic `/tmp` tree inside Python code execution to dry-run selection, exclusion, subcategory sampling, and byte-budget logic across presets before changing disk.
3. Treat synthetic `/tmp` checks as selection/budget dry-runs only; delegate real Node `scripts/lib/utils.js` YAML parsing, real `git` state, `wl-copy`/`xclip`, and live Hugo build verification to Antigravity."""


def has_path_prefix(rel_path: str, prefix: str) -> bool:
    clean = prefix.rstrip("/")
    return rel_path == clean or rel_path.startswith(clean + "/")


def is_sensitive_file(filename: str) -> bool:
    lower = filename.lower()
    return lower == ".env" or lower.startswith(".env.") or os.path.splitext(lower)[1] in SENSITIVE_EXTENSIONS


def is_generated_bundle_file(filename: str) -> bool:
    return bool(BUNDLE_FILE_RE.match(filename))


def pluralize(n: int, singular: str, plural: str | None = None) -> str:
    return f"{n} {singular if n == 1 else (plural or singular + 's')}"


def matches_explicit_paths(rel_path: str, patterns: list[str]) -> bool:
    for raw in patterns:
        pat = re.sub(r"^(?:\./)+", "", raw.strip().replace("\\", "/")).lstrip("/")
        if not pat:
            continue
        if any(ch in pat for ch in "*?["):
            if fnmatch.fnmatch(rel_path, pat):
                return True
        elif has_path_prefix(rel_path, pat):
            return True
    return False


def matches_preset(rel_path: str, preset: str | None) -> bool:
    if not preset:
        return True
    rule = PRESET_RULES[preset]
    return rel_path in rule["files"] or rel_path.startswith(rule["prefixes"])


def copy_file_to_clipboard(file_path: str) -> tuple[bool, str]:
    if not sys.platform.startswith("linux"):
        return False, f"unsupported platform: {sys.platform} (Ubuntu Linux only)"
    uri = f"{Path(file_path).resolve().as_uri()}\r\n".encode("utf-8")
    wl, x11 = bool(os.environ.get("WAYLAND_DISPLAY")), bool(os.environ.get("DISPLAY"))
    cmds: list[tuple[list[str], str]] = []
    if wl and shutil.which("wl-copy"):
        cmds.append((["wl-copy", "--type", "text/uri-list"], "wl-copy"))
    if x11 and shutil.which("xclip"):
        cmds.append((["xclip", "-selection", "clipboard", "-t", "text/uri-list", "-i"], "xclip"))
    if not cmds:
        if not wl and not x11:
            return False, "no display server (WAYLAND_DISPLAY/DISPLAY) detected"
        return False, f"install clipboard tool: sudo apt install {'wl-clipboard' if wl else 'xclip'}"
    err = "unknown error"
    for cmd, lbl in cmds:
        try:
            r = subprocess.run(cmd, input=uri, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10, check=False)
            if r.returncode == 0:
                return True, lbl
            err = f"{lbl} exited with code {r.returncode}"
        except Exception as exc:
            err = f"{lbl} failed ({exc})"
    return False, err


def run_cmd(
    cmd: list[str], cwd: str, timeout: int = 20, stdin_text: str | None = None, env: dict | None = None,
) -> subprocess.CompletedProcess | None:
    try:
        return subprocess.run(
            cmd, input=stdin_text, capture_output=True, text=True,
            cwd=cwd, timeout=timeout, check=False, env=env,
        )
    except Exception:
        return None


def run_git(args: list[str], cwd: str) -> subprocess.CompletedProcess | None:
    return run_cmd(["git", *args], cwd, timeout=10)


def get_git_metadata(cwd: str, extra_excludes: set[str], include_history: bool, is_meta: bool) -> dict:
    info: dict = {
        "branch": None, "commit": None, "base_branch": None,
        "is_integration_branch": False, "commits_ahead_of_main": 0,
        "commits_behind_main": 0, "dirty_files": [],
    }
    res_branch = run_git(["rev-parse", "--abbrev-ref", "HEAD"], cwd)
    if res_branch and res_branch.returncode == 0:
        branch = res_branch.stdout.strip()
        info["branch"] = branch
        info["is_integration_branch"] = branch in {"staging", "integration"}
    res_sha = run_git(["rev-parse", "--short", "HEAD"], cwd)
    if res_sha and res_sha.returncode == 0:
        info["commit"] = res_sha.stdout.strip()
    for cand in ("origin/main", "main"):
        chk = run_git(["rev-parse", "--verify", "--quiet", cand], cwd)
        if chk and chk.returncode == 0:
            info["base_branch"] = cand
            break
    if info["base_branch"]:
        rev = run_git(["rev-list", "--left-right", "--count", f"{info['base_branch']}...HEAD"], cwd)
        if rev and rev.returncode == 0:
            parts = rev.stdout.strip().split()
            if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
                info["commits_behind_main"], info["commits_ahead_of_main"] = int(parts[0]), int(parts[1])
        if info["commits_ahead_of_main"] > 0:
            dstat = run_git(["diff", "--stat", f"{info['base_branch']}...HEAD"], cwd)
            if dstat and dstat.returncode == 0:
                lines = [ln.rstrip() for ln in dstat.stdout.splitlines() if ln.strip()]
                info["base_diff_stat"] = lines if len(lines) <= 30 else lines[:29] + [lines[-1]]
    res_status = run_git(["status", "--porcelain"], cwd)
    if res_status and res_status.returncode == 0:
        dirty = set()
        for line in res_status.stdout.splitlines():
            if len(line) > 3:
                rel = line[3:].strip().split(" -> ")[-1].strip('"').replace("\\", "/")
                fname = os.path.basename(rel)
                if fname not in EXCLUDE_FILES and not is_sensitive_file(fname) and not is_generated_bundle_file(fname) and rel not in extra_excludes:
                    dirty.add(rel)
        info["dirty_files"] = sorted(dirty)
    if include_history:
        fmt = "--pretty=format:===COMMIT===%n%cd%x1f%h%x1f%s"
        res = run_git(["log", "--no-merges", "-n", "10", "--name-status", fmt, "--date=format:%Y-%m-%d %H:%M"], cwd)
        commits = []
        if res and res.returncode == 0 and res.stdout.strip():
            for block in res.stdout.strip().split("===COMMIT==="):
                lines = block.strip().splitlines()
                if not lines:
                    continue
                header = lines[0].split("\x1f", 2)
                if len(header) != 3:
                    continue
                files_mod = [ln.strip() for ln in lines[1:] if re.match(r"^[A-Z][0-9]*\s+(.+)", ln.strip())]
                if len(files_mod) > RECENT_COMMIT_FILES_CAP:
                    extra = len(files_mod) - RECENT_COMMIT_FILES_CAP
                    files_mod = files_mod[:RECENT_COMMIT_FILES_CAP] + [f"... (+{extra} more)"]
                commits.append({"date": header[0], "sha": header[1], "subject": header[2], "files": files_mod})
        info["recent_commits"] = commits
    if is_meta:
        bres = run_git(["log", "--no-merges", "-n", "15", "--stat", "--date=short", "--format=%ad | %h | %s", "--", "generate_context.py"], cwd)
        if bres and bres.returncode == 0:
            info["bundler_commits"] = [ln.rstrip() for ln in bres.stdout.splitlines() if ln.strip()]
    return info


def get_changed_files_since(git_ref: str, cwd: str) -> set[str]:
    changed: set[str] = set()
    ref_lower = git_ref.lower()
    target = "HEAD" if ref_lower in ("dirty", "uncommitted", "wip") else ("@{yesterday}" if ref_lower == "yesterday" else git_ref)
    res_diff = run_git(["diff", "--name-only", target], cwd)
    if res_diff and res_diff.returncode == 0:
        changed.update(ln.strip().replace("\\", "/") for ln in res_diff.stdout.splitlines() if ln.strip())
    elif res_diff is not None:
        print(f"Warning: git diff failed for '--since {git_ref}': {res_diff.stderr.strip()}", file=sys.stderr)
    res_untracked = run_git(["ls-files", "--others", "--exclude-standard"], cwd)
    if res_untracked and res_untracked.returncode == 0:
        changed.update(ln.strip().replace("\\", "/") for ln in res_untracked.stdout.splitlines() if ln.strip())
    return changed


def collect_hugo_stats_summary(root_dir: str) -> dict:
    stats_path = os.path.join(root_dir, "hugo_stats.json")
    if not os.path.isfile(stats_path):
        return {"present": False}
    try:
        st = os.stat(stats_path)
        with open(stats_path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        els = raw.get("htmlElements") or {}
        stat_classes = set(els.get("classes") or [])
        counts = {
            "tags": len(els.get("tags") or []),
            "classes": len(stat_classes),
            "ids": len(els.get("ids") or []),
        }
        if not stat_classes:
            return {
                "present": True,
                "status": "empty_or_stale",
                "mtime_utc": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
                "bytes": st.st_size,
                "counts": counts,
            }
        scss_classes: set[str] = set()
        scss_root = os.path.join(root_dir, "assets", "scss")
        if os.path.isdir(scss_root):
            for r, _, fs in os.walk(scss_root):
                for fn in fs:
                    if fn.endswith(".scss"):
                        txt = Path(r, fn).read_text(encoding="utf-8", errors="replace")
                        txt = re.sub(r"/\*[\s\S]*?\*/|//.*", "", txt)
                        scss_classes.update(SCSS_CLASS_RE.findall(txt))
        js_text_parts: list[str] = []
        js_root = os.path.join(root_dir, "assets", "js")
        if os.path.isdir(js_root):
            for r, _, fs in os.walk(js_root):
                for fn in fs:
                    if fn.endswith(".js"):
                        js_text_parts.append(Path(r, fn).read_text(encoding="utf-8", errors="replace"))
        js_blob = "\n".join(js_text_parts)
        missing = sorted(c for c in scss_classes if c not in stat_classes and not re.search(rf"(?<![a-zA-Z0-9_-]){re.escape(c)}(?![a-zA-Z0-9_-])", js_blob))
        return {
            "present": True,
            "mtime_utc": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
            "bytes": st.st_size,
            "status": "ok",
            "counts": counts,
            "scss_custom_classes_missing_from_stats": missing[:60],
        }
    except Exception as exc:
        return {"present": False, "error": str(exc)}


def collect_build_metrics(root_dir: str) -> dict:
    if not shutil.which("hugo"):
        return {"error": "hugo binary not found"}
    env = {**os.environ, "HUGO_ENVIRONMENT": "production"}
    with tempfile.TemporaryDirectory(prefix="onm_hugo_metrics_") as tmpdir:
        res = run_cmd(
            ["hugo", "--noBuildLock", "--gc", "--minify", "--templateMetrics", "--templateMetricsHints", "--printPathWarnings", "-d", tmpdir],
            root_dir, timeout=120, env=env,
        )
        if res is None:
            return {"error": "hugo build timed out or failed to start"}
        combined = (res.stdout or "") + "\n" + (res.stderr or "")
        m_ms = re.search(r"Total in\s+(\d+)\s*ms", combined)
        m_static = re.search(r"Static files\s*│\s*(\d+)", combined)
        warnings = [ln.strip() for ln in combined.splitlines() if ln.strip().startswith("WARN")]
        top_templates: list[str] = []
        in_table = False
        for ln in combined.splitlines():
            if "duration" in ln and "template" in ln:
                in_table = True
                continue
            if in_table:
                if not ln.strip():
                    if top_templates:
                        break
                    continue
                if set(ln.strip()) <= {"-", " "}:
                    continue
                top_templates.append(re.sub(r"\s{2,}", " | ", ln.strip()))
                if len(top_templates) >= 25:
                    break
        html_pages = sum(1 for _, _, fs in os.walk(tmpdir) for fn in fs if fn.endswith(".html"))
        css_bytes = sum(os.path.getsize(p) for p in glob.glob(os.path.join(tmpdir, "css", "style*.css")))
        js_bytes = sum(os.path.getsize(p) for p in glob.glob(os.path.join(tmpdir, "js", "script*.js")))
        si_path = os.path.join(tmpdir, "searchindex.json")
        return {
            "exit_code": res.returncode,
            "build_ms": int(m_ms.group(1)) if m_ms else None,
            "path_warnings": warnings[:25],
            "top_templates": top_templates,
            "artifact_sizes": {
                "html_pages": html_pages,
                "css_bytes": css_bytes,
                "script_js_bytes": js_bytes,
                "searchindex_bytes": os.path.getsize(si_path) if os.path.isfile(si_path) else 0,
                "static_files_copied": int(m_static.group(1)) if m_static else None,
            },
        }


def collect_diagnostics(root_dir: str, preset: str | None, with_build_metrics: bool) -> dict:
    tools: dict[str, str] = {}
    for key, cmd in (("hugo", ["hugo", "version"]), ("node", ["node", "-v"]), ("python", [sys.executable, "--version"])):
        res = run_cmd(cmd, root_dir, timeout=5)
        if res and res.returncode == 0:
            lines = (res.stdout or res.stderr).strip().splitlines()
            if lines:
                tools[key] = lines[0]
    diag: dict = {"tools": tools}

    if os.path.isfile(os.path.join(root_dir, "scripts", "validateContent.js")) and shutil.which("node"):
        res = run_cmd(["node", "scripts/validateContent.js", "--strict"], root_dir, timeout=25)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["validate_content"] = {"exit_code": res.returncode, "output": lines[:80]}

    norm_js = os.path.join(root_dir, "scripts", "normalizeContent.js")
    norm_py = os.path.join(root_dir, "scripts", "normalize_content.py")
    norm_cmd = (
        ["node", "scripts/normalizeContent.js", "--check"]
        if (os.path.isfile(norm_js) and shutil.which("node"))
        else ([sys.executable, "scripts/normalize_content.py", "--check"] if os.path.isfile(norm_py) else None)
    )
    if norm_cmd:
        res = run_cmd(norm_cmd, root_dir, timeout=15)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["normalize_content"] = {"exit_code": res.returncode, "output": lines[:40]}

    graph_js = os.path.join(root_dir, "scripts", "buildSiteGraph.js")
    if os.path.isfile(graph_js) and shutil.which("node"):
        res = run_cmd(["node", "scripts/buildSiteGraph.js", "--check"], root_dir, timeout=20)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["build_site_graph"] = {"exit_code": res.returncode, "output": lines[:20]}

    audit_js = os.path.join(root_dir, "scripts", "auditContributors.js")
    audit_py = os.path.join(root_dir, "scripts", "audit_contributors.py")
    audit_cmd = (
        ["node", "scripts/auditContributors.js", "--json"]
        if (os.path.isfile(audit_js) and shutil.which("node"))
        else ([sys.executable, "scripts/audit_contributors.py", "--json"] if os.path.isfile(audit_py) else None)
    )
    if audit_cmd:
        res = run_cmd(audit_cmd, root_dir, timeout=15)
        if res is not None:
            entry: dict = {"exit_code": res.returncode}
            try:
                parsed = json.loads(res.stdout)
                entry["stats"] = parsed.get("stats") or {}
                entry["top_unprofiled"] = (parsed.get("unprofiled_contributors") or [])[:15]
            except Exception:
                entry["error"] = (res.stderr or res.stdout).strip()[:200]
            diag["audit_contributors"] = entry

    if preset in ("site", "ui", "meta"):
        diag["hugo_stats"] = collect_hugo_stats_summary(root_dir)
    if with_build_metrics:
        diag["build_metrics"] = collect_build_metrics(root_dir)
    return diag


def split_frontmatter(content: str) -> tuple[str, str]:
    clean = content.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    for delim in ("---", "+++"):
        m_open = re.match(rf"^{re.escape(delim)}[ \t]*\n", clean)
        if m_open:
            rest = clean[m_open.end():]
            m_close = re.search(rf"(?m)^{re.escape(delim)}[ \t]*$", rest)
            if m_close:
                return clean[: m_open.end() + m_close.end()], rest[m_close.end():].lstrip("\n")
    return "", clean


def strip_code_blocks(body: str) -> tuple[list[str], int, int, int]:
    segments: list[str] = []
    cur_seg: list[str] = []
    in_fence, fence_char, fence_len = False, "", 0
    in_indented, prev_blank = False, True
    omitted_blocks = omitted_lines = omitted_words = 0
    for ln in body.splitlines():
        m_fence = re.match(r"^[ ]{0,3}(`{3,}|~{3,})(.*)$", ln)
        is_blank = not ln.strip()
        is_indented = ln.startswith("    ") or ln.startswith("\t")
        if in_fence:
            omitted_lines += 1
            omitted_words += len(ln.split())
            if m_fence and m_fence.group(1)[0] == fence_char and len(m_fence.group(1)) >= fence_len and not m_fence.group(2).strip():
                in_fence, prev_blank = False, True
            continue
        if in_indented:
            if is_blank or is_indented:
                omitted_lines += 1
                if is_indented:
                    omitted_words += len(ln.split())
                continue
            in_indented, prev_blank = False, True
        if m_fence or (prev_blank and is_indented and not is_blank):
            if cur_seg:
                segments.append("\n".join(cur_seg))
                cur_seg = []
            if m_fence:
                in_fence, fence_char, fence_len = True, m_fence.group(1)[0], len(m_fence.group(1))
            else:
                in_indented = True
            omitted_blocks += 1
            omitted_lines += 1
            omitted_words += len(ln.split())
            prev_blank = False
        else:
            cur_seg.append(ln)
            prev_blank = is_blank
    if cur_seg:
        segments.append("\n".join(cur_seg))
    return segments, omitted_blocks, omitted_lines, omitted_words


def extract_internal_links(segments: list[str]) -> list[str]:
    found: set[str] = set()
    for seg in segments:
        for raw in MD_LINK_RE.findall(seg) + HUGO_REF_RE.findall(seg) + HTML_HREF_RE.findall(seg):
            target = raw.strip().strip("<>")
            if target and not target.lower().startswith(("http://", "https://", "mailto:", "tel:", "javascript:", "data:", "#")):
                found.add(target)
    return sorted(found)


def compact_markdown_content(content: str, min_body_chars: int = 600, min_body_lines: int = 12) -> tuple[str, dict | None]:
    fm, body = split_frontmatter(content)
    if not body.strip():
        return content, None
    body_lines = body.splitlines()
    if len(body) <= min_body_chars and sum(1 for ln in body_lines if ln.strip()) <= min_body_lines:
        return content, None
    segments, omitted_blocks, omitted_lines, omitted_words = strip_code_blocks(body)
    kept_blocks: list[str] = []
    for seg in segments:
        sc_events: list[tuple[int, int, str]] = []
        occupied: list[tuple[int, int]] = []
        overlaps = lambda a, b: any(not (b <= s or a >= e) for s, e in occupied)
        for m in PAIRED_SHORTCODE_RE.finditer(seg):
            if overlaps(m.start(), m.end()):
                continue
            open_tag, inner, close_tag = (m.group(1), m.group(3), m.group(4)) if m.group(1) else (m.group(5), m.group(7), m.group(8))
            inner_clean = inner.strip()
            if len(inner_clean) <= 240 and inner_clean.count("\n") <= 4:
                snippet = m.group(0).strip()
            else:
                nested = [nm.group(0).strip() for nm in SHORTCODE_RE.finditer(inner)]
                omitted_words += len(inner_clean.split())
                omitted_lines += inner_clean.count("\n") + 1
                snippet = (
                    f"{open_tag}\n  <!-- ... prose omitted ... -->\n  " + "\n  ".join(nested) + f"\n{close_tag}"
                    if nested else f"{open_tag} <!-- ... ~{len(inner_clean.split())} words omitted ... --> {close_tag}"
                )
            sc_events.append((m.start(), m.end(), snippet))
            occupied.append((m.start(), m.end()))
        for m in SHORTCODE_RE.finditer(seg):
            if not overlaps(m.start(), m.end()):
                sc_events.append((m.start(), m.end(), m.group(0).strip()))
                occupied.append((m.start(), m.end()))
        sc_events.sort(key=lambda x: x[0])

        def scan_plain(chunk: str) -> None:
            nonlocal omitted_lines, omitted_words
            for ln in chunk.splitlines():
                stripped = ln.strip()
                if not stripped:
                    continue
                if HEADING_RE.match(ln):
                    kept_blocks.append(stripped)
                elif MD_IMAGE_RE.search(stripped) or HTML_EMBED_RE.search(stripped):
                    if len(stripped) <= 220:
                        kept_blocks.append(stripped)
                    else:
                        embeds = MD_IMAGE_RE.findall(stripped) + HTML_EMBED_RE.findall(stripped)
                        kept_blocks.extend(embeds)
                        omitted_words += max(0, len(stripped.split()) - sum(len(e.split()) for e in embeds))
                else:
                    omitted_lines += 1
                    omitted_words += len(stripped.split())

        pos = 0
        for start, end, snippet in sc_events:
            scan_plain(seg[pos:start])
            kept_blocks.append(snippet)
            pos = end
        scan_plain(seg[pos:])
    if omitted_lines == 0 and omitted_blocks == 0:
        return content, None
    omitted: dict = {"lines": omitted_lines, "words": omitted_words}
    if omitted_blocks:
        omitted["code_blocks"] = omitted_blocks
    return "\n\n".join(([fm] if fm else []) + (["\n".join(kept_blocks)] if kept_blocks else [])), omitted


def clean_toml_content(content: str) -> str:
    return "\n".join(ln for ln in content.splitlines() if not re.match(r"^\s*#{10,}", ln))


def sample_json_object(content: str, max_keys: int) -> tuple[str, bool]:
    try:
        data = json.loads(content)
    except Exception:
        return content, False
    if not isinstance(data, dict) or len(data) <= max_keys:
        return content, False
    sampled = dict(list(data.items())[:max_keys])
    sampled["_elided"] = f"{len(data) - max_keys} additional entries elided"
    return json.dumps(sampled, indent=2), True


def sample_site_graph_json(content: str, max_entries: int = 2) -> tuple[str, bool]:
    try:
        data = json.loads(content)
    except Exception:
        return content, False
    if not isinstance(data, dict):
        return content, False

    def cap_dict(obj: object, limit: int) -> tuple[object, bool]:
        if not isinstance(obj, dict) or len(obj) <= limit:
            return obj, False
        out = dict(list(obj.items())[:limit])
        out["_elided"] = f"{len(obj) - limit} additional entries elided"
        return out, True

    def cap_list(obj: object, limit: int) -> tuple[object, bool]:
        if not isinstance(obj, list) or len(obj) <= limit:
            return obj, False
        return [*obj[:limit], {"_elided": f"{len(obj) - limit} additional items elided"}], True

    changed = False
    sampled: dict = {}
    for k, v in data.items():
        if k == "initiatives":
            sampled[k], c = cap_dict(v, max_entries)
            changed = changed or c
        elif k == "stewardship":
            sampled[k], c = cap_dict(v, max(1, max_entries))
            changed = changed or c
        elif k == "contributors" and isinstance(v, dict):
            contrib_out: dict = {}
            for ck, cv in v.items():
                if ck == "by_slug":
                    contrib_out[ck], c = cap_dict(cv, max_entries)
                    changed = changed or c
                elif ck in ("directory", "recent_spotlights"):
                    contrib_out[ck], c = cap_list(cv, max_entries)
                    changed = changed or c
                else:
                    contrib_out[ck] = cv
            sampled[k] = contrib_out
        else:
            sampled[k] = v
    if not changed:
        return content, False
    return json.dumps(sampled, indent=2, ensure_ascii=False), True


def normalize_icon_str(raw: str) -> str | None:
    s = raw.strip().lower()
    m = re.match(r"^(?:fa-)?(solid|regular|brands)\s+(?:fa-)?([a-z0-9-]+)$", s)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    m2 = re.match(r"^fa([srb])\s+(?:fa-)?([a-z0-9-]+)$", s)
    if m2:
        return f"{ {'s': 'solid', 'r': 'regular', 'b': 'brands'}[m2.group(1)] }:{m2.group(2)}"
    return None


def find_enclosing_bundle(rel_path: str, leaf_dirs: set[str], branch_dirs: set[str]) -> str | None:
    parent = os.path.dirname(rel_path)
    if parent in leaf_dirs:
        return f"{parent}/index.md"
    if parent in branch_dirs:
        return f"{parent}/_index.md"
    cur = parent
    while cur and cur != "content":
        if cur in leaf_dirs:
            return f"{cur}/index.md"
        nxt = os.path.dirname(cur)
        if nxt == cur:
            break
        cur = nxt
    return None


def walk_repo(root_dir: str, extra_excludes: set[str]) -> dict:
    text_files: dict[str, tuple[str, str, int, int, bool, bool]] = {}
    content_md_files: list[str] = []
    content_non_md: list[str] = []
    leaf_dirs: set[str] = set()
    branch_dirs: set[str] = set()
    plugin_code_files: list[str] = []
    plugin_collapsed: dict[str, int] = defaultdict(int)
    media_top_files: dict[str, list[str]] = defaultdict(list)
    media_collapsed: dict[str, int] = defaultdict(int)
    media_og_counts: dict[str, int] = defaultdict(int)
    bulk_dirs: dict[str, dict] = defaultdict(lambda: {"files": 0, "bytes": 0, "exts": Counter()})
    rule_hits: Counter = Counter()

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDE_DIRS)
        rel_dir = os.path.relpath(root, root_dir).replace("\\", "/")
        if rel_dir == "content" or rel_dir.startswith("content/"):
            if "index.md" in files:
                leaf_dirs.add(rel_dir)
            elif "_index.md" in files:
                branch_dirs.add(rel_dir)
        for fn in sorted(files):
            if fn in EXCLUDE_FILES:
                rule_hits["EXCLUDE_FILES"] += 1
                continue
            if is_sensitive_file(fn) or is_generated_bundle_file(fn):
                continue
            full_path = os.path.join(root, fn)
            rel_path = os.path.relpath(full_path, root_dir).replace("\\", "/")
            if rel_path in extra_excludes:
                continue
            ext = os.path.splitext(fn)[1].lower().strip()
            try:
                fsize = os.path.getsize(full_path)
            except OSError:
                continue

            plugin_root = next((p for p in PLUGIN_MAP_PATHS if has_path_prefix(rel_path, p)), None)
            if plugin_root is not None:
                rule_hits["PLUGIN_MAP_PATHS"] += 1
                bdir = plugin_root if plugin_root != "static/plugins" else ("static/plugins/font-awesome" if has_path_prefix(rel_path, "static/plugins/font-awesome") else plugin_root)
                bulk_dirs[bdir]["files"] += 1
                bulk_dirs[bdir]["bytes"] += fsize
                bulk_dirs[bdir]["exts"][ext or "(none)"] += 1
                if ext in PLUGIN_CODE_EXTENSIONS:
                    plugin_code_files.append(rel_path)
                    text_files[rel_path] = (full_path, ext, fsize, 0, True, False)
                else:
                    parts = rel_path[len(plugin_root) + 1:].split("/")
                    plugin_collapsed[f"{plugin_root}/{parts[0]}" if len(parts) > 1 else plugin_root] += 1
                continue

            media_root = next((p for p in MEDIA_MAP_PATHS if has_path_prefix(rel_path, p)), None)
            if media_root is not None:
                rule_hits["MEDIA_MAP_PATHS"] += 1
                bulk_dirs[media_root]["files"] += 1
                bulk_dirs[media_root]["bytes"] += fsize
                bulk_dirs[media_root]["exts"][ext or "(none)"] += 1
                parts = rel_path[len(media_root) + 1:].split("/")
                if OG_GENERATED_RE.search(fn):
                    media_og_counts[media_root] += 1
                elif len(parts) > 1:
                    media_collapsed[f"{media_root}/{parts[0]}"] += 1
                else:
                    media_top_files[media_root].append(rel_path)
                continue

            if rel_path.startswith("content/") and ext != ".md":
                content_non_md.append(rel_path)
                bulk_dirs["content (non-md)"]["files"] += 1
                bulk_dirs["content (non-md)"]["bytes"] += fsize
                bulk_dirs["content (non-md)"]["exts"][ext or "(none)"] += 1
                if ext not in EXCLUDE_EXTENSIONS:
                    text_files[rel_path] = (full_path, ext, fsize, 0, False, True)
                continue

            if ext in EXCLUDE_EXTENSIONS:
                continue
            is_blog_comp = rel_path.startswith("content/blog/") and (ext in {".json", ".csv", ".ipynb", ".py", ".sh", ".txt"} or fn == "Dockerfile")
            if rel_path in EXCLUDE_BUNDLE_PATHS:
                rule_hits["EXCLUDE_BUNDLE_PATHS"] += 1
            if GOOGLE_VERIFY_RE.match(rel_path):
                rule_hits["GOOGLE_VERIFY_RE"] += 1
            if rel_path in SAMPLED_CACHE_JSON_FILES:
                rule_hits["SAMPLED_CACHE_JSON_FILES"] += 1
            if rel_path.startswith("content/") and ext == ".md":
                content_md_files.append(rel_path)
            text_files[rel_path] = (full_path, ext, fsize, 0, False, is_blog_comp)

    siblings: dict[str, list[str]] = defaultdict(list)
    og_variants: dict[str, list[str]] = defaultdict(list)
    for rel_asset in content_non_md:
        owner = find_enclosing_bundle(rel_asset, leaf_dirs, branch_dirs)
        if not owner:
            continue
        m_og = OG_GENERATED_RE.search(os.path.basename(rel_asset))
        if m_og:
            og_variants[owner].append(m_og.group(1).lower())
        else:
            siblings[owner].append(os.path.relpath(rel_asset, os.path.dirname(owner)).replace("\\", "/"))

    collapsed_assets: dict[str, str] = {}
    for bucket, count in sorted(plugin_collapsed.items()):
        collapsed_assets[bucket] = f"{count} non-code files"
    for root_p, paths in sorted(media_top_files.items()):
        if len(paths) > MEDIA_LIST_LIMIT:
            media_collapsed[root_p] += len(paths)
    for bucket, count in sorted(media_collapsed.items()):
        collapsed_assets[bucket] = f"{count} asset files"
    for root_p, count in sorted(media_og_counts.items()):
        collapsed_assets[f"{root_p} (generated OG)"] = f"{count} generated OG images"

    bulk_summary = {
        k: {"files": v["files"], "bytes": v["bytes"], "exts": dict(v["exts"].most_common(8))}
        for k, v in sorted(bulk_dirs.items())
    }
    return {
        "text_files": text_files,
        "content_md_files": sorted(content_md_files),
        "plugin_code_files": sorted(plugin_code_files),
        "collapsed_assets": collapsed_assets,
        "bulk_dirs": bulk_summary,
        "siblings": {k: sorted(v) for k, v in siblings.items()},
        "og_variants": {k: sorted(set(v)) for k, v in og_variants.items()},
        "rule_hits": dict(sorted(rule_hits.items())),
    }


def batch_parse_frontmatter(root_dir: str, rel_paths: list[str]) -> dict[str, dict]:
    if not rel_paths:
        return {}
    if os.path.isfile(os.path.join(root_dir, "scripts", "lib", "utils.js")) and shutil.which("node"):
        node_code = (
            "const fs=require('fs'),path=require('path');"
            "const {parseFrontMatter}=require('./scripts/lib/utils.js');"
            "const rels=JSON.parse(fs.readFileSync(0,'utf8'));"
            "const out={};"
            "for(const rel of rels){try{"
            "const fm=parseFrontMatter(fs.readFileSync(path.join(process.cwd(),rel),'utf8'));"
            "if(fm&&typeof fm==='object'&&Object.keys(fm).length)out[rel]=fm;"
            "}catch(e){out[rel]={_parse_error:String(e&&e.message||e)};}}"
            "process.stdout.write(JSON.stringify(out));"
        )
        res = run_cmd(["node", "-e", node_code], root_dir, timeout=25, stdin_text=json.dumps(rel_paths))
        if res and res.returncode == 0 and res.stdout.strip():
            try:
                parsed = json.loads(res.stdout)
                if isinstance(parsed, dict):
                    return parsed
            except Exception:
                pass
    out: dict[str, dict] = {}
    yaml_mod = tomllib_mod = None
    try:
        import yaml as yaml_mod
    except ImportError:
        pass
    try:
        import tomllib as tomllib_mod
    except ImportError:
        pass
    for rel in rel_paths:
        try:
            fm_block, _ = split_frontmatter(Path(root_dir, rel).read_text(encoding="utf-8", errors="replace"))
            lines = fm_block.splitlines()
            if len(lines) < 3:
                continue
            delim, inner = lines[0].strip(), "\n".join(lines[1:-1])
            obj = yaml_mod.safe_load(inner) if (delim == "---" and yaml_mod) else (tomllib_mod.loads(inner) if (delim == "+++" and tomllib_mod) else None)
            if isinstance(obj, dict) and obj:
                out[rel] = json.loads(json.dumps(obj, default=str))
        except Exception as exc:
            out[rel] = {"_parse_error": str(exc)}
    return out


def parse_all_content(root_dir: str, content_md_files: list[str]) -> dict[str, dict]:
    fm_map = batch_parse_frontmatter(root_dir, content_md_files)
    parsed: dict[str, dict] = {}
    for rel in content_md_files:
        raw_bytes = Path(root_dir, rel).read_bytes()
        raw_sha = hashlib.sha256(raw_bytes).hexdigest()[:16]
        raw_text = raw_bytes.decode("utf-8", errors="replace").lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n").rstrip("\n")
        _, body = split_frontmatter(raw_text)
        segments, _, _, _ = strip_code_blocks(body)
        plain_body = "\n".join(segments)
        fm = fm_map.get(rel) or {}
        fm_keys = sorted(k for k, v in fm.items() if v is not None and v != "" and v != [] and k != "_parse_error")
        headings = [ln.strip() for ln in plain_body.splitlines() if HEADING_RE.match(ln)]
        sc_counter = Counter(SHORTCODE_NAME_RE.findall(plain_body))
        icons: set[str] = set()
        for soc in (fm.get("social") if isinstance(fm.get("social"), list) else []):
            if isinstance(soc, dict) and isinstance(soc.get("icon"), str):
                norm = normalize_icon_str(soc["icon"])
                if norm:
                    icons.add(norm)
        for m in FA_CLASS_RE.finditer(plain_body):
            if m.group(1) and m.group(2):
                icons.add(f"{m.group(1)}:{m.group(2)}")
            elif m.group(3) and m.group(4):
                icons.add(f"{ {'s': 'solid', 'r': 'regular', 'b': 'brands'}[m.group(3)] }:{m.group(4)}")
        parsed[rel] = {
            "raw_bytes": len(raw_bytes),
            "sha256": raw_sha,
            "raw_content": raw_text,
            "lines": raw_text.count("\n") + 1,
            "fm": fm,
            "fm_keys": fm_keys,
            "headings": headings,
            "shortcode_counts": dict(sorted(sc_counter.items())),
            "shortcodes": sorted(sc_counter),
            "internal_links": extract_internal_links(segments),
            "content_icons": sorted(icons),
            "body_words": len(plain_body.split()),
        }
    return parsed


def _section_key(rel_path: str) -> str:
    parts = rel_path.split("/")
    if len(parts) >= 4 and parts[1] == "neuromorphic-computing":
        return "/".join(parts[:3])
    return "/".join(parts[:2]) if len(parts) >= 3 else "content"


def _nested_get(d: dict, dotted: str):
    cur = d
    for part in dotted.split("."):
        if isinstance(cur, dict) and part in cur:
            cur = cur[part]
        else:
            return None
    return cur


def _has_nonempty_key(fm: dict, key: str) -> bool:
    if key in fm and fm[key] is not None and fm[key] != "" and fm[key] != []:
        return True
    cas = fm.get("cascade")
    return isinstance(cas, dict) and key in cas and cas[key] is not None and cas[key] != "" and cas[key] != []


def _slug_from_rel(rel_path: str) -> str:
    parts = rel_path.split("/")
    return parts[-2] if parts[-1] == "index.md" else os.path.splitext(parts[-1])[0]


def _read_registered_icons(root_dir: str) -> list[tuple[str, str]]:
    p = os.path.join(root_dir, "data", "used_icons.yml")
    if not os.path.isfile(p):
        return []
    return USED_ICON_RE.findall(Path(p).read_text(encoding="utf-8", errors="replace"))


def _compute_unused_icons(root_dir: str, reg_icons: list[tuple[str, str]], parsed_content: dict[str, dict]) -> list[str]:
    if not reg_icons:
        return []
    corpus_parts: list[str] = []
    for base in ("layouts", "data", "config", "assets/js"):
        full = os.path.join(root_dir, base)
        if not os.path.isdir(full):
            continue
        for r, _, fs in os.walk(full):
            for fn in fs:
                rp = os.path.relpath(os.path.join(r, fn), root_dir).replace("\\", "/")
                if rp == "data/used_icons.yml":
                    continue
                if os.path.splitext(fn)[1].lower() in (".html", ".toml", ".yml", ".yaml", ".json", ".js", ".ts"):
                    corpus_parts.append(Path(r, fn).read_text(encoding="utf-8", errors="replace"))
    hugo_toml = os.path.join(root_dir, "hugo.toml")
    if os.path.isfile(hugo_toml):
        corpus_parts.append(Path(hugo_toml).read_text(encoding="utf-8", errors="replace"))
    for info in parsed_content.values():
        corpus_parts.append(info["raw_content"])
    blob = "\n".join(corpus_parts)
    unused: list[str] = []
    for style, name in reg_icons:
        esc = re.escape(name)
        pat = re.compile(
            rf"(?:fa-{esc}(?![a-z0-9-])|(?:solid|regular|brands)\s+{esc}(?![a-z0-9-])"
            rf"|icon-(?:solid|regular|brands)-{esc}(?![a-z0-9-])|\"(?:icon|icon_name|name)\"\s+\"{esc}\""
            rf"|(?:icon|name)\s*[:=]\s*[\"']?(?:fa[srb]?\s+|fa-(?:solid|regular|brands)\s+|(?:solid|regular|brands)\s+)?(?:fa-)?{esc}[\"']?(?![a-z0-9-]))",
            re.IGNORECASE,
        )
        if not pat.search(blob):
            unused.append(f"{style}:{name}")
    return sorted(unused)


def _find_unread_fm_keys(root_dir: str, all_fm_keys: Counter) -> dict[str, int]:
    layouts_dir = os.path.join(root_dir, "layouts")
    if not os.path.isdir(layouts_dir):
        return {}
    chunks = [
        Path(r, fn).read_text(encoding="utf-8", errors="replace")
        for r, _, fs in os.walk(layouts_dir) for fn in fs
        if fn.endswith((".html", ".xml", ".json"))
    ]
    blob = "\n".join(chunks)
    unread: dict[str, int] = {}
    for k, cnt in all_fm_keys.most_common():
        if k in HUGO_BUILTIN_FM_KEYS:
            continue
        if not re.search(rf"(?<![a-zA-Z0-9_-]){re.escape(k)}(?![a-zA-Z0-9_-])", blob):
            unread[k] = cnt
    return unread


def build_partial_graph(root_dir: str) -> dict:
    layouts_dir = os.path.join(root_dir, "layouts")
    partials_dir = os.path.join(layouts_dir, "_partials")
    if not os.path.isdir(partials_dir):
        return {}
    partials: dict[str, dict] = {}
    for r, _, fs in os.walk(partials_dir):
        for fn in sorted(fs):
            if not fn.endswith(".html"):
                continue
            full = os.path.join(r, fn)
            key = os.path.relpath(full, partials_dir).replace("\\", "/")
            txt = Path(full).read_text(encoding="utf-8", errors="replace")
            m_out = re.search(r"OUTPUT:\s*(.+)", txt)
            partials[key] = {
                "cached": False,
                "output": m_out.group(1).strip() if m_out else None,
                "calls": set(),
                "called_by": set(),
            }
    all_blobs: list[str] = []
    for r, _, fs in os.walk(layouts_dir):
        for fn in sorted(fs):
            if not fn.endswith((".html", ".xml", ".json")):
                continue
            full = os.path.join(r, fn)
            rel = os.path.relpath(full, root_dir).replace("\\", "/")
            txt = Path(full).read_text(encoding="utf-8", errors="replace")
            all_blobs.append(txt)
            caller_p = rel[len("layouts/_partials/"):] if rel.startswith("layouts/_partials/") else None
            for kind, raw_tgt in PARTIAL_CALL_RE.findall(txt):
                tgt = raw_tgt if raw_tgt.endswith(".html") else f"{raw_tgt}.html"
                if tgt in partials:
                    if kind == "partialCached":
                        partials[tgt]["cached"] = True
                    partials[tgt]["called_by"].add(rel)
                    if caller_p and caller_p in partials:
                        partials[caller_p]["calls"].add(tgt)
    blob = "\n".join(all_blobs)
    out_partials: dict[str, dict] = {}
    unreferenced: list[str] = []
    for key in sorted(partials):
        rec = partials[key]
        callers = sorted(rec["called_by"])
        if not callers and f'"{key}"' in blob:
            callers = ["(dynamic)"]
        entry: dict = {"callers": len(callers)}
        if 0 < len(callers) <= 3:
            entry["called_by"] = [c.removeprefix("layouts/") for c in callers]
        if rec["cached"]:
            entry["cached"] = True
        if rec["calls"]:
            entry["calls"] = sorted(rec["calls"])
        if rec["output"]:
            entry["output"] = rec["output"]
        out_partials[key] = entry
        if not callers:
            unreferenced.append(key)
    res: dict = {"total_partials": len(out_partials), "partials": out_partials}
    if unreferenced:
        res["unreferenced"] = unreferenced
    return res


def build_asset_graph(root_dir: str, parsed_content: dict[str, dict]) -> dict:
    style_p = os.path.join(root_dir, "layouts", "_partials", "essentials", "style.html")
    scss_pipeline = (
        [x for x in RES_GET_RE.findall(Path(style_p).read_text(encoding="utf-8", errors="replace")) if x.startswith("scss/")]
        if os.path.isfile(style_p) else []
    )
    main_scss = os.path.join(root_dir, "assets", "scss", "main.scss")
    main_imports = (
        SCSS_IMPORT_RE.findall(Path(main_scss).read_text(encoding="utf-8", errors="replace"))
        if os.path.isfile(main_scss) else []
    )
    script_p = os.path.join(root_dir, "layouts", "_partials", "essentials", "script.html")
    js_global = (
        [x for x in RES_GET_RE.findall(Path(script_p).read_text(encoding="utf-8", errors="replace")) if x.startswith(("js/", "plugins/"))]
        if os.path.isfile(script_p) else []
    )
    js_page_scoped: dict[str, list[str]] = defaultdict(list)
    ref_blobs: list[str] = []
    layouts_dir = os.path.join(root_dir, "layouts")
    if os.path.isdir(layouts_dir):
        for r, _, fs in os.walk(layouts_dir):
            for fn in sorted(fs):
                if fn.endswith((".html", ".xml")):
                    full = os.path.join(r, fn)
                    txt = Path(full).read_text(encoding="utf-8", errors="replace")
                    ref_blobs.append(txt)
                    rel = os.path.relpath(full, root_dir).replace("\\", "/")
                    for js_path in PAGE_SCRIPT_RE.findall(txt):
                        js_page_scoped[js_path].append(rel)
    js_dir = os.path.join(root_dir, "assets", "js")
    if os.path.isdir(js_dir):
        for r, _, fs in os.walk(js_dir):
            for fn in fs:
                if fn.endswith(".js"):
                    ref_blobs.append(Path(r, fn).read_text(encoding="utf-8", errors="replace"))
    for info in parsed_content.values():
        ref_blobs.append(info["raw_content"])
    scss_classes: set[str] = set()
    apply_refs: list[str] = []
    scss_dir = os.path.join(root_dir, "assets", "scss")
    if os.path.isdir(scss_dir):
        for r, _, fs in os.walk(scss_dir):
            for fn in fs:
                if fn.endswith(".scss"):
                    raw_lines = Path(r, fn).read_text(encoding="utf-8", errors="replace").splitlines()
                    kept = []
                    for ln in raw_lines:
                        st = ln.strip()
                        if st.startswith("@apply"):
                            apply_refs.append(st)
                        elif not st.startswith("//"):
                            kept.append(ln)
                    clean = re.sub(r"/\*[\s\S]*?\*/|'[^']*'|\"[^\"]*\"", "", "\n".join(kept))
                    scss_classes.update(SCSS_CLASS_RE.findall(clean))
    ref_blob = "\n".join(ref_blobs + apply_refs)
    ignore = {
        "dark", "group", "prose", "not-prose", "hover", "focus", "active",
        "visible", "hidden", "reverse", "footnote-ref", "footnote-backref",
    }
    unused_scss = sorted(
        c for c in scss_classes
        if c not in ignore and not re.search(rf"(?<![a-zA-Z0-9_-]){re.escape(c)}(?![a-zA-Z0-9_-])", ref_blob)
    )
    return {
        "scss_pipeline": scss_pipeline,
        "main_scss_imports": main_imports,
        "js_global": js_global,
        "js_page_scoped": {k: sorted(v) for k, v in sorted(js_page_scoped.items())},
        "unused_scss_classes": unused_scss[:40],
    }


def build_census_and_graph(root_dir: str, parsed_content: dict[str, dict], include_graph: bool) -> tuple[dict, dict | None, list[tuple[str, str]]]:
    by_section: dict[str, dict] = {}
    sc_dir = os.path.join(root_dir, "layouts", "_shortcodes")
    defined_sc = sorted(os.path.splitext(f)[0] for f in os.listdir(sc_dir) if f.endswith((".html", ".md"))) if os.path.isdir(sc_dir) else []
    sc_usage: dict[str, dict] = {s: {"files": 0, "uses": 0, "samples": []} for s in defined_sc}
    legacy_hits: dict[str, list[str]] = {k: [] for k in LEGACY_FM_KEYS}
    opt_hits: dict[str, list[str]] = {k: [] for k in OPTIONAL_FM_KEYS}
    all_fm_keys: Counter = Counter()
    content_icons: set[str] = set()

    contributors: dict[str, dict] = {}
    organizations: dict[str, dict] = {}
    hardware: dict[str, dict] = {}
    software: dict[str, dict] = {}
    hw_linked = sw_linked = contrib_orcid = contrib_affil = partner_count = 0

    for rel, info in sorted(parsed_content.items()):
        fm = info["fm"]
        is_branch = os.path.basename(rel) == "_index.md"
        sec = _section_key(rel)
        srec = by_section.setdefault(sec, {"branch_files": 0, "leaf_files": 0, "subcategories": Counter(), "fm_keys": Counter(), "enum_values": defaultdict(Counter)})
        if is_branch:
            srec["branch_files"] += 1
        else:
            srec["leaf_files"] += 1
            sub_parts = rel[len(sec) + 1:].split("/") if rel.startswith(sec + "/") else []
            if len(sub_parts) >= 3:
                srec["subcategories"][sub_parts[0]] += 1
        for k in info["fm_keys"]:
            srec["fm_keys"][k] += 1
            all_fm_keys[k] += 1
        for ek in LOW_CARD_ENUM_KEYS:
            val = _nested_get(fm, ek)
            if isinstance(val, (str, bool)) and str(val) != "":
                srec["enum_values"][ek][str(val)] += 1
        for sc_name, cnt in info["shortcode_counts"].items():
            rec = sc_usage.setdefault(sc_name, {"files": 0, "uses": 0, "samples": []})
            rec["files"] += 1
            rec["uses"] += cnt
            if len(rec["samples"]) < 3:
                rec["samples"].append(rel)
        content_icons.update(info["content_icons"])
        for lk in LEGACY_FM_KEYS:
            if _has_nonempty_key(fm, lk):
                legacy_hits[lk].append(rel)
        for ok in OPTIONAL_FM_KEYS:
            if _has_nonempty_key(fm, ok):
                opt_hits[ok].append(rel)

        if is_branch:
            continue
        slug = _slug_from_rel(rel)
        if rel.startswith("content/contributors/"):
            socials = fm.get("social") if isinstance(fm.get("social"), list) else []
            domains = []
            has_orcid = bool(fm.get("orcid"))
            for soc in socials:
                if isinstance(soc, dict):
                    link = str(soc.get("link") or "")
                    if "orcid.org" in link.lower():
                        has_orcid = True
                    m_dom = re.match(r"^https?://(?:www\.)?([^/]+)", link)
                    if m_dom:
                        domains.append(m_dom.group(1).lower())
            if has_orcid:
                contrib_orcid += 1
            if fm.get("affiliation"):
                contrib_affil += 1
            contributors[slug] = {
                "title": fm.get("title"), "role": fm.get("role"), "affiliation": fm.get("affiliation"),
                "has_bio_summary": bool(fm.get("bio_summary")), "expertise": fm.get("expertise") or [],
                "has_image": bool(fm.get("image")), "lastmod": str(fm.get("lastmod")) if fm.get("lastmod") else None,
                "social_domains": sorted(set(domains)), "has_orcid": has_orcid,
            }
        elif rel.startswith("content/ecosystem/directory/"):
            cn = fm.get("collaboration_network") if isinstance(fm.get("collaboration_network"), dict) else {}
            is_partner = bool(cn.get("enabled"))
            if is_partner:
                partner_count += 1
            organizations[slug] = {
                "title": fm.get("title"), "group": fm.get("group"), "org_type": fm.get("org_type"),
                "city": fm.get("city"), "country": fm.get("country"), "region": fm.get("region"),
                "is_partner": is_partner, "partner_status": cn.get("status") if is_partner else None,
                "hardware_slugs": [], "software_slugs": [],
            }
        elif rel.startswith("content/neuromorphic-computing/hardware/"):
            org_obj = fm.get("organization")
            org_name = org_obj.get("name") if isinstance(org_obj, dict) else (org_obj if isinstance(org_obj, str) else None)
            org_slug = org_obj.get("org_slug") if isinstance(org_obj, dict) else fm.get("org_slug")
            org_slug = str(org_slug).strip() if org_slug else None
            if org_slug:
                hw_linked += 1
            prod = fm.get("product") if isinstance(fm.get("product"), dict) else {}
            hardware[slug] = {
                "title": fm.get("title"), "org_name": org_name, "org_slug": org_slug,
                "release_year": prod.get("release_year") or fm.get("release_year"),
                "chip_type": prod.get("chip_type") or fm.get("chip_type"),
                "software": fm.get("software") or [],
            }
        elif rel.startswith("content/neuromorphic-computing/software/"):
            raw_org = fm.get("organization")
            if isinstance(raw_org, list):
                org_slugs = [str(x).strip() for x in raw_org if str(x).strip()]
            elif isinstance(raw_org, dict):
                v = raw_org.get("org_slug") or raw_org.get("slug")
                org_slugs = [str(v).strip()] if v else []
            elif isinstance(raw_org, str) and raw_org.strip():
                org_slugs = [raw_org.strip()]
            else:
                org_slugs = []
            if org_slugs:
                sw_linked += 1
            parts = rel[len("content/neuromorphic-computing/software/"):].split("/")
            home_cat = parts[0] if len(parts) >= 3 else ""
            software[slug] = {
                "title": fm.get("title"), "home_category": home_cat,
                "secondary_categories": fm.get("secondary_categories") or [],
                "organization_slugs": org_slugs, "maintainers": fm.get("maintainers") or fm.get("author") or [],
                "hardware_tags": fm.get("hardware_tags") or [],
                "source_code": fm.get("source_code") or fm.get("repo"),
                "supports_NIR": bool(fm.get("supports_NIR")),
                "supports_hardware": fm.get("supports_hardware") or [],
            }

    reg_icons = _read_registered_icons(root_dir)
    unused_icons = _compute_unused_icons(root_dir, reg_icons, parsed_content)

    formatted_sections: dict[str, dict] = {}
    for sec, rec in sorted(by_section.items()):
        entry: dict = {"branch_files": rec["branch_files"], "leaf_files": rec["leaf_files"]}
        if rec["subcategories"]:
            entry["subcategories"] = dict(sorted(rec["subcategories"].items()))
        entry["fm_keys"] = dict(rec["fm_keys"].most_common())
        if rec["enum_values"]:
            entry["enum_values"] = {k: dict(v.most_common(12)) for k, v in sorted(rec["enum_values"].items())}
        formatted_sections[sec] = entry

    census = {
        "total_md_files": len(parsed_content),
        "by_section": formatted_sections,
        "shortcode_usage": dict(sorted(sc_usage.items())),
        "content_icons": sorted(content_icons),
        "unused_registered_icons": unused_icons,
        "legacy_key_hits": {k: {"count": len(v), "paths": v[:10]} for k, v in legacy_hits.items() if v},
        "unread_fm_keys": _find_unread_fm_keys(root_dir, all_fm_keys),
        "optional_key_hits": {
            k: ({"count": len(v), "paths": v} if len(v) <= 10 else {"count": len(v)})
            for k, v in opt_hits.items()
        },
        "entity_graph_summary": {
            "contributors_total": len(contributors),
            "contributors_with_orcid": contrib_orcid,
            "contributors_with_affiliation": contrib_affil,
            "organizations_total": len(organizations),
            "partners_total": partner_count,
            "hardware_linked_to_org": f"{hw_linked}/{len(hardware)}",
            "software_linked_to_org": f"{sw_linked}/{len(software)}",
        },
    }

    graph: dict | None = None
    if include_graph:
        dangling: set[str] = set()
        for hslug, h in hardware.items():
            oslug = h.get("org_slug")
            if oslug:
                if oslug in organizations:
                    organizations[oslug]["hardware_slugs"].append(hslug)
                else:
                    dangling.add(f"hardware:{hslug}->{oslug}")
        for sslug, s in software.items():
            for oslug in s.get("organization_slugs") or []:
                if oslug in organizations:
                    organizations[oslug]["software_slugs"].append(sslug)
                else:
                    dangling.add(f"software:{sslug}->{oslug}")
        for o in organizations.values():
            o["hardware_slugs"].sort()
            o["software_slugs"].sort()
        graph = {
            "contributors": dict(sorted(contributors.items())),
            "organizations": dict(sorted(organizations.items())),
            "hardware": dict(sorted(hardware.items())),
            "software": dict(sorted(software.items())),
            "coverage_gaps": {
                "hardware_missing_org_slug": sorted(k for k, v in hardware.items() if not v.get("org_slug")),
                "software_missing_organization": sorted(k for k, v in software.items() if not v.get("organization_slugs")),
                "contributors_missing_orcid": {
                    "count": sum(1 for v in contributors.values() if not v.get("has_orcid")),
                    "slugs": sorted(k for k, v in contributors.items() if not v.get("has_orcid")),
                },
                "contributors_missing_role_or_affiliation": sum(1 for v in contributors.values() if not (v.get("role") and v.get("affiliation"))),
                "dangling_org_refs": sorted(dangling),
            },
        }
    return census, graph, reg_icons


def _feature_set(rel_path: str, parsed_content: dict[str, dict]) -> set[str]:
    info = parsed_content.get(rel_path) or {}
    return set(info.get("fm_keys") or []) | {f"sc:{s}" for s in (info.get("shortcodes") or [])}


def select_schema_exemplars(
    candidates: list[str], s_dir: str, parsed_content: dict[str, dict], limit: int,
) -> tuple[set[str], int, dict]:
    cand_sorted = sorted(candidates)
    feats = {p: _feature_set(p, parsed_content) for p in cand_sorted}
    all_feats = set().union(*feats.values()) if feats else set()
    prefix = s_dir + "/"
    groups: dict[str, list[str]] = defaultdict(list)
    for p in cand_sorted:
        parts = p[len(prefix):].split("/")
        groups[parts[0] if len(parts) >= 3 else ""].append(p)

    if limit <= 0 or (len(groups) <= 1 and len(cand_sorted) <= limit):
        return set(cand_sorted), 0, {
            "total_leaves": len(cand_sorted), "subcategories": len(groups) if len(groups) > 1 else 0,
            "selected": cand_sorted, "covered_keys": len(all_feats), "total_keys": len(all_feats), "missed_keys": [],
        }

    selected: list[str] = []
    covered: set[str] = set()
    remaining = set(cand_sorted)

    if len(groups) > 1:
        for gk in sorted(groups):
            best = sorted(groups[gk], key=lambda p: (-len(feats[p] - covered), -len(feats[p]), p))[0]
            selected.append(best)
            covered.update(feats[best])
            remaining.discard(best)

    target = max(limit, len(selected)) if len(groups) > 1 else limit
    while remaining and len(selected) < target:
        pick = sorted(remaining, key=lambda p: (-len(feats[p] - covered), -len(feats[p]), p))[0]
        selected.append(pick)
        covered.update(feats[pick])
        remaining.discard(pick)

    selected_set = set(selected)
    missed = sorted(all_feats - covered)
    return selected_set, len(cand_sorted) - len(selected_set), {
        "total_leaves": len(cand_sorted), "subcategories": len(groups) if len(groups) > 1 else 0,
        "selected": selected, "covered_keys": len(covered), "total_keys": len(all_feats), "missed_keys": missed[:40],
    }


def compute_selection(
    inventory: dict,
    parsed_content: dict[str, dict],
    preset: str | None,
    explicit_paths: list[str],
    changed_files: set[str] | None,
    sample_limit: int,
) -> tuple[list[tuple[str, str, str, bool]], dict[str, int], dict[str, dict], dict[str, int]]:
    candidates: list[tuple[str, str, str, bool]] = []
    for rel_path, (full_path, ext, _, _, is_plugin_code, is_blog_comp) in sorted(inventory["text_files"].items()):
        explicit_hit = bool(explicit_paths) and matches_explicit_paths(rel_path, explicit_paths)
        if changed_files is not None and rel_path not in changed_files:
            continue
        if is_plugin_code and not explicit_hit:
            continue
        if not explicit_hit:
            if explicit_paths and not preset:
                continue
            if not matches_preset(rel_path, preset):
                continue
            is_meta_self = (preset == "meta" and rel_path == "generate_context.py")
            if not is_meta_self and (rel_path in EXCLUDE_BUNDLE_PATHS or GOOGLE_VERIFY_RE.match(rel_path)):
                continue
            if is_blog_comp:
                continue
            if ext in SCRIPTING_EXTENSIONS and not (rel_path.startswith("scripts/") or is_meta_self):
                continue
            if ext not in LAYOUT_EXTENSIONS and ext not in SCRIPTING_EXTENSIONS:
                continue
        candidates.append((rel_path, full_path, ext, explicit_hit))

    sampling_groups: dict[str, list[str]] = defaultdict(list)
    total_leaves: dict[str, int] = defaultdict(int)
    for rel_path, _, ext, explicit_hit in candidates:
        if ext != ".md" or os.path.basename(rel_path) == "_index.md":
            continue
        for s_dir in SAMPLING_DIRS:
            if rel_path.startswith(s_dir + "/"):
                total_leaves[s_dir] += 1
                if not explicit_hit and sample_limit > 0:
                    sampling_groups[s_dir].append(rel_path)
                break

    allowed: set[str] = set()
    member_set: set[str] = set()
    elided: dict[str, int] = {}
    coverage: dict[str, dict] = {}
    for s_dir, group_paths in sorted(sampling_groups.items()):
        member_set.update(group_paths)
        chosen, elided_n, cov = select_schema_exemplars(group_paths, s_dir, parsed_content, sample_limit)
        allowed.update(chosen)
        coverage[s_dir] = cov
        if elided_n > 0:
            elided[s_dir] = elided_n

    selected = [item for item in candidates if not (item[0] in member_set and item[0] not in allowed)]
    return selected, elided, coverage, dict(total_leaves)


def assemble_files(
    inventory: dict,
    parsed_content: dict[str, dict],
    selected: list[tuple[str, str, str, bool]],
    content_mode: str,
    full_data: bool,
    since_active: bool,
    elided: dict[str, int],
    total_leaves: dict[str, int],
    reg_icons: list[tuple[str, str]],
    root_dir: str,
    include_icon_catalog: bool,
    build_entries: bool = True,
) -> tuple[dict[str, dict], dict[str, dict[str, int]], list[str], dict]:
    sample_caches = not full_data and not since_active
    bundled: dict[str, dict] = {}
    by_top_dir: dict[str, dict[str, int]] = defaultdict(lambda: {"files": 0, "bytes": 0})
    selected_set = {item[0] for item in selected}

    if build_entries:
        for rel_path, full_path, ext, explicit_hit in selected:
            is_content_md = rel_path.startswith("content/") and ext == ".md"
            is_leaf_md = is_content_md and os.path.basename(rel_path) != "_index.md"
            try:
                if content_mode == "parsed" and is_leaf_md and not explicit_hit and rel_path in parsed_content:
                    pc = parsed_content[rel_path]
                    entry: dict = {
                        "mode": "parsed", "bytes": pc["raw_bytes"], "lines": pc["lines"],
                        "sha256": pc["sha256"], "fm": pc["fm"], "body_words": pc["body_words"],
                    }
                    for opt_k in ("headings", "shortcodes", "internal_links"):
                        if pc[opt_k]:
                            entry[opt_k] = pc[opt_k]
                    if rel_path in inventory["siblings"]:
                        entry["siblings"] = inventory["siblings"][rel_path]
                    if rel_path in inventory["og_variants"]:
                        entry["og_variants"] = inventory["og_variants"][rel_path]
                    byte_len = len(json.dumps(entry, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
                else:
                    raw_bytes = Path(full_path).read_bytes()
                    raw_sha = hashlib.sha256(raw_bytes).hexdigest()[:16]
                    raw_content = raw_bytes.decode("utf-8", errors="replace").lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n").rstrip("\n")
                    if not raw_content.strip():
                        continue
                    content, mode, note, omitted = raw_content, "full", None, None
                    internal_links: list[str] = []
                    if content_mode == "compact" and is_leaf_md and not explicit_hit:
                        content, omitted = compact_markdown_content(raw_content)
                        if omitted:
                            mode = "compact"
                            internal_links = (parsed_content.get(rel_path) or {}).get("internal_links") or []
                    if ext == ".toml":
                        content = clean_toml_content(content)
                    elif ext == ".json" and sample_caches and not explicit_hit and rel_path in SAMPLED_CACHE_JSON_FILES:
                        max_k = SAMPLED_CACHE_JSON_FILES[rel_path]
                        if rel_path == "data/site_graph.json":
                            content, was_sampled = sample_site_graph_json(content, max_k)
                            if was_sampled:
                                mode, note = "sampled", f"sampled: compiled site_graph.json capped at {max_k} entries per collection (--full-data for full)"
                        else:
                            content, was_sampled = sample_json_object(content, max_k)
                            if was_sampled:
                                mode, note = "sampled", f"sampled: auto-generated cache capped at {max_k} top-level keys"
                    byte_len = len(content.encode("utf-8"))
                    entry = {"mode": mode, "bytes": byte_len, "lines": content.count("\n") + 1, "sha256": raw_sha, "content": content}
                    if omitted:
                        entry["omitted"] = omitted
                    if note:
                        entry["note"] = note
                    if rel_path in inventory["siblings"]:
                        entry["siblings"] = inventory["siblings"][rel_path]
                    if rel_path in inventory["og_variants"]:
                        entry["og_variants"] = inventory["og_variants"][rel_path]
                    if internal_links:
                        entry["internal_links"] = internal_links
                bundled[rel_path] = entry
                top_dir = rel_path.split("/", 1)[0] if "/" in rel_path else "(root)"
                by_top_dir[top_dir]["files"] += 1
                by_top_dir[top_dir]["bytes"] += byte_len
            except Exception as exc:
                print(f"Warning: skipped {rel_path}: {exc}", file=sys.stderr)

    unbundled: list[str] = []
    collapsed_dir_set = set(SAMPLING_DIRS)
    for rel_path in sorted(inventory["text_files"]):
        if rel_path in selected_set:
            continue
        if any(os.path.basename(rel_path) != "_index.md" and rel_path.startswith(sd + "/") for sd in collapsed_dir_set):
            continue
        unbundled.append(rel_path)
    for sd in sorted(elided):
        tot = total_leaves.get(sd, elided[sd])
        unbundled.append(f"{sd}/... ({elided[sd]} of {tot} leaf files elided)")
    for sd in sorted(collapsed_dir_set):
        if sd not in elided and total_leaves.get(sd, 0) == 0:
            rem = sum(1 for p in inventory["content_md_files"] if os.path.basename(p) != "_index.md" and p.startswith(sd + "/"))
            if rem > 0:
                unbundled.append(f"{sd}/... ({rem} of {rem} leaf files elided)")
    unbundled.sort()

    npm_svgs = os.path.join(root_dir, "node_modules", "@fortawesome", "fontawesome-free", "svgs")
    svgs_root = npm_svgs if os.path.isdir(npm_svgs) else os.path.join(root_dir, "static", "plugins", "font-awesome", "svgs")
    svg_count = 0
    fa_catalog: dict[str, list[str]] = {}
    if os.path.isdir(svgs_root):
        for style in ("solid", "regular", "brands"):
            sdir = os.path.join(svgs_root, style)
            if os.path.isdir(sdir):
                names = sorted(os.path.splitext(fn)[0] for fn in os.listdir(sdir) if fn.lower().endswith(".svg"))
                svg_count += len(names)
                if include_icon_catalog and names:
                    fa_catalog[style] = names
    asset_map: dict = {
        "plugin_code_files": inventory["plugin_code_files"],
        "collapsed_assets": inventory["collapsed_assets"],
        "registered_icons": len(reg_icons),
        "svg_files_on_disk": svg_count,
    }
    if include_icon_catalog and fa_catalog:
        asset_map["fa_icons"] = fa_catalog
    return bundled, dict(sorted(by_top_dir.items(), key=lambda kv: -kv[1]["bytes"])), unbundled, asset_map


def read_usage_summary(root_dir: str) -> dict:
    log_path = os.path.join(root_dir, USAGE_LOG_REL)
    if not os.path.isfile(log_path):
        return {"total_runs": 0, "by_preset": {}, "recent": []}
    rows: list[dict] = []
    try:
        for ln in Path(log_path).read_text(encoding="utf-8", errors="replace").splitlines():
            ln = ln.strip()
            if ln:
                rows.append(json.loads(ln))
    except Exception:
        return {"total_runs": 0, "by_preset": {}, "recent": []}
    tail = rows[-50:]
    by_preset: dict[str, dict] = defaultdict(lambda: {"runs": 0, "kb_sum": 0.0, "ms_sum": 0, "spec_runs": 0})
    for r in tail:
        pk = str(r.get("preset") or "custom")
        by_preset[pk]["runs"] += 1
        by_preset[pk]["kb_sum"] += float(r.get("kb") or 0)
        by_preset[pk]["ms_sum"] += int(r.get("ms") or 0)
        if r.get("is_spec"):
            by_preset[pk]["spec_runs"] += 1
    agg = {
        k: {"runs": v["runs"], "spec_runs": v["spec_runs"], "avg_kb": round(v["kb_sum"] / v["runs"], 1), "avg_ms": round(v["ms_sum"] / v["runs"])}
        for k, v in sorted(by_preset.items())
    }
    return {"total_runs": len(rows), "window": len(tail), "by_preset": agg, "recent": tail[-10:]}


def build_meta_blocks(
    root_dir: str,
    inventory: dict,
    parsed_content: dict[str, dict],
    reg_icons: list[tuple[str, str]],
    shared_overhead_bytes: int = 0,
) -> tuple[dict, dict]:
    manifest_files: list[dict] = []
    largest: list[tuple[int, int, str]] = []
    for rel_path, (full_path, ext, fsize, _, _, _) in sorted(inventory["text_files"].items()):
        pc = parsed_content.get(rel_path)
        if pc:
            lines = pc["lines"]
        else:
            try:
                lines = Path(full_path).read_bytes().count(b"\n") + 1
            except OSError:
                lines = 0
        rec: dict = {"p": rel_path, "b": fsize, "l": lines, "ext": ext}
        if pc and pc["fm_keys"]:
            rec["fm_keys"] = pc["fm_keys"]
        if pc and pc["shortcodes"]:
            rec["shortcodes"] = pc["shortcodes"]
        manifest_files.append(rec)
        largest.append((fsize, lines, rel_path))
    repo_manifest = {"files": manifest_files, "binary_and_bulk_dirs": inventory["bulk_dirs"]}
    manifest_bytes = len(json.dumps(repo_manifest, separators=(",", ":")).encode("utf-8"))
    extra_overhead = {"site": 15_000, "ui": 12_000, "data": 35_000, "meta": manifest_bytes + 18_000}

    preset_matrix: dict[str, dict] = {}
    site_coverage: dict[str, dict] = {}
    for p_name in ("site", "ui", "data", "meta"):
        rule = PRESET_RULES[p_name]
        sel, el, cov, tl = compute_selection(inventory, parsed_content, p_name, [], None, rule["default_sample_limit"])
        bf, btd, _, _ = assemble_files(inventory, parsed_content, sel, rule["content_mode"], False, False, el, tl, reg_icons, root_dir, False, build_entries=True)
        total_b = sum(v["bytes"] for v in btd.values())
        est_bytes = total_b + shared_overhead_bytes + extra_overhead[p_name]
        preset_matrix[p_name] = {
            "bundled_files": len(bf), "elided_files": sum(el.values()),
            "est_json_kb": round(est_bytes / 1024, 1),
            "est_tokens": est_bytes // 4,
            "by_top_dir": btd,
        }
        if p_name == "site":
            site_coverage = cov

    largest.sort(key=lambda x: (-x[0], x[2]))
    meta_telemetry = {
        "preset_matrix": preset_matrix,
        "largest_files_repo": [{"path": p, "bytes": b, "lines": ln} for b, ln, p in largest[:25]],
        "sampling_coverage": site_coverage,
        "rule_hit_counts": inventory["rule_hits"],
        "usage_summary": read_usage_summary(root_dir),
    }
    return repo_manifest, meta_telemetry


def build_system_prompt(preset: str | None, is_spec: bool, git_meta: dict, payload_keys: set[str]) -> str:
    if preset == "meta":
        base = META_DIRECTIVE
    elif is_spec:
        base = SPEC_DIRECTIVE
    elif preset == "data":
        base = DATA_DIRECTIVE
    else:
        base = CODE_DIRECTIVE
    parts = [base.strip()]
    if not is_spec and git_meta.get("is_integration_branch"):
        base_br = git_meta.get("base_branch") or "main"
        ahead = git_meta.get("commits_ahead_of_main", 0)
        parts.append(
            f"WARNING: Bundle generated from integration branch `{git_meta.get('branch')}` "
            f"({ahead} commits ahead of `{base_br}`). Before emitting direct bash patches "
            f"destined for a `main` PR, warn the user about staging drift and recommend "
            f"regenerating on a clean `main` worktree or using `--spec` handoff to Antigravity."
        )
    key_notes = [
        "`files[path]` (`mode`, `bytes`, `lines`, `sha256`, `content` or `fm` for `parsed`, "
        "`omitted` prose counts for `compact` leaves keeping FM/headings/shortcodes/embeds)"
    ]
    for k, desc in (
        ("partial_graph", "`partial_graph` (Hugo partial contracts, `cached`, `calls`, `callers`, `unreferenced`)"),
        ("asset_graph", "`asset_graph` (SCSS pipeline, global vs page-scoped JS, `unused_scss_classes`)"),
        ("content_census", "`content_census` (section counts, shortcodes, unused icons, `legacy_key_hits`, `unread_fm_keys`, optional keys, KG summary)"),
        ("entity_graph", "`entity_graph` (full contributors/orgs/hardware/software graph + `coverage_gaps`)"),
        ("repo_manifest", "`repo_manifest` (synthetic `/tmp` dry-run index + binary dir stats)"),
        ("meta_telemetry", "`meta_telemetry` (`preset_matrix`, `largest_files_repo`, `sampling_coverage`, `rule_hit_counts`, `usage_summary`)"),
        ("diagnostics", "`diagnostics` (tool versions, validator/normalizer output, optional `audit_contributors`/`hugo_stats`/`build_metrics`)"),
        ("asset_map", "`asset_map` (plugin code files, collapsed media counts, icon counts, optional `fa_icons`)"),
    ):
        if k in payload_keys:
            key_notes.append(desc)
    addendum = "BUNDLE (schema v5): " + "; ".join(key_notes) + "."
    if not is_spec and preset != "meta":
        addendum += " When Python code execution is enabled, query the attached JSON and dry-run every patch anchor (`assert content.count(old) == 1`) against `files[path][\"content\"]` before emitting bash commands."
    parts.append(addendum)
    return "\n\n".join(parts)


def append_usage_log(root_dir: str, branch: str | None, preset: str | None, is_spec: bool, argv: list[str], files_n: int, kb: float, ms: int) -> None:
    try:
        log_path = os.path.join(root_dir, USAGE_LOG_REL)
        os.makedirs(os.path.dirname(log_path), exist_ok=True)
        entry = {"ts": datetime.now(timezone.utc).isoformat(), "branch": branch, "preset": preset or "custom", "is_spec": is_spec, "argv": argv, "files": files_n, "kb": round(kb, 1), "ms": ms}
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry, separators=(",", ":")) + "\n")
    except OSError:
        pass


def _style(text: str, code: str, enabled: bool) -> str:
    return f"\033[{code}m{text}\033[0m" if enabled else text


def print_run_summary(
    output_file: str,
    preset_tag: str,
    is_spec: bool,
    content_mode: str,
    git_meta: dict,
    bundled_count: int,
    elided: dict[str, int],
    by_top_dir: dict[str, dict[str, int]],
    diagnostics: dict | None,
    size_kb: float,
    est_tokens: int,
    elapsed_ms: int,
    clipboard_result: tuple[bool, str] | None,
) -> None:
    color = sys.stdout.isatty() and not os.environ.get("NO_COLOR")
    bold = lambda s: _style(s, "1", color)
    dim = lambda s: _style(s, "2", color)
    cyan = lambda s: _style(s, "36", color)
    green = lambda s: _style(s, "32", color)
    yellow = lambda s: _style(s, "33", color)
    red = lambda s: _style(s, "31", color)

    mode_lbl = "SPEC" if is_spec else preset_tag.upper()
    branch = git_meta.get("branch") or "detached"
    commit = git_meta.get("commit")
    git_ref = f"{branch}@{commit}" if commit else branch
    elided_total = sum(elided.values())
    files_lbl = f"{bundled_count} bundled" + (f", {elided_total} elided" if elided_total else "")

    print()
    print(f"{bold('ONM Context Bundle')} {dim('(schema v5)')}  {cyan(f'[{preset_tag} / {mode_lbl}]')}  {dim(git_ref)}")
    print(f"  {dim('Output ')}  {output_file}")
    print(f"  {dim('Stats  ')}  {bold(f'{size_kb:,.1f} KB')}  |  ~{est_tokens:,} tokens  |  {files_lbl}  |  mode={content_mode}  |  {elapsed_ms:,} ms")

    if by_top_dir:
        print(f"\n  {bold('Breakdown')}")
        rows = list(by_top_dir.items())[:8]
        total_b = max(sum(v["bytes"] for v in by_top_dir.values()), 1)
        name_w = max(len(d) for d, _ in rows)
        for d, info in rows:
            kb = info["bytes"] / 1024
            pct = info["bytes"] / total_b
            bar_n = max(1, round(pct * 16))
            bar = cyan("█" * bar_n) + dim("░" * (16 - bar_n))
            print(f"    {d:<{name_w}}  {info['files']:>3} files  {kb:>6.1f} KB  {bar}  {pct*100:>4.1f}%")
        if len(by_top_dir) > 8:
            print(f"    {dim(f'... +{len(by_top_dir) - 8} more directories')}")

    if diagnostics:
        checks: list[str] = []
        vc = diagnostics.get("validate_content")
        if vc is not None:
            ok = vc.get("exit_code") == 0
            checks.append(f"validate={green('OK') if ok else red('FAIL')}")
        nc = diagnostics.get("normalize_content")
        if nc is not None:
            ok = nc.get("exit_code") == 0
            checks.append(f"normalize={green('OK') if ok else red('FAIL')}")
        bg = diagnostics.get("build_site_graph")
        if bg is not None:
            ok = bg.get("exit_code") == 0
            checks.append(f"graph={green('OK') if ok else red('FAIL')}")
        ac = diagnostics.get("audit_contributors")
        if ac and isinstance(ac.get("stats"), dict):
            checks.append(f"contributors={ac['stats'].get('total_profiles', '?')}")
        hs = diagnostics.get("hugo_stats")
        if hs and hs.get("present"):
            hs_lbl = yellow("empty") if hs.get("status") == "empty_or_stale" else green("present")
            checks.append(f"hugo_stats={hs_lbl}")
        bm = diagnostics.get("build_metrics")
        if bm and bm.get("build_ms") is not None:
            checks.append(f"hugo_build={bm['build_ms']}ms")
        if checks:
            print(f"\n  {dim('Checks ')}  " + "  |  ".join(checks))

    if clipboard_result is not None:
        copied, detail = clipboard_result
        status = green(f"Copied file via {detail} (paste directly to attach)") if copied else yellow(f"Skipped ({detail})")
        print(f"  {dim('Clip   ')}  {status}")

    if not is_spec and git_meta.get("is_integration_branch"):
        base_br = git_meta.get("base_branch") or "main"
        ahead = git_meta.get("commits_ahead_of_main", 0)
        print(f"\n  {yellow('Tip:')} On integration branch {bold(branch)} ({ahead} ahead of {base_br}). Use {cyan('--spec')} or branch off {base_br} for PR patches.")
    print()


def render_text_bundle(ordered_payload: dict) -> str:
    manifest = {k: v for k, v in ordered_payload.items() if k != "files"}
    files_map = ordered_payload.get("files") or {}
    chunks = [
        '<manifest format="json">',
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")),
        "</manifest>",
    ]
    for rel_path, entry in files_map.items():
        attrs = f'path="{rel_path}" mode="{entry.get("mode", "full")}" lines="{entry.get("lines", 0)}"'
        body = (
            entry["content"]
            if "content" in entry
            else json.dumps(
                {k: v for k, v in entry.items() if k not in ("mode", "bytes", "lines", "sha256")},
                ensure_ascii=False, separators=(",", ":"),
            )
        )
        chunks.append(f"<file {attrs}>\n{body}\n</file>")
    return "\n".join(chunks) + "\n"


def parse_args() -> argparse.Namespace:
    description = """Generate a schema v5 context bundle (.txt) for AI Studio and Antigravity.

PRESETS (pick one, or omit for 'site'):
  site   (default) Full layouts/SCSS/JS/config/data/scripts + schema-coverage
                   content exemplars (best for cross-cutting refactors & audits).
  ui               Focused layouts/SCSS/JS/config/data + partial/asset graphs
                   (no scripts/content/CI; ~25-40% smaller for template/style/JS work).
  data             All content frontmatter parsed as JSON + entity graph + logic
                   partials & schemas (best for HW/SW PRs, ORCID & KG research).
  meta             generate_context.py + CI/scripts + repo_manifest + preset
                   telemetry & usage log (best for bundler/CI evolution).

MODIFIER:
  --spec           Switch any preset to Antigravity Handoff Spec mode (outputs
                   exact contracts & verification checklist instead of bash patches)."""
    epilog = """EXAMPLES:
  python3 generate_context.py                          # site preset (code patch mode)
  python3 generate_context.py --spec                   # site preset (Antigravity spec)
  python3 generate_context.py --preset data            # KG, ORCID & ticket PR prep
  python3 generate_context.py --preset meta --build-metrics
  python3 generate_context.py --since dirty            # uncommitted/untracked changes
  python3 generate_context.py --paths layouts/header.html assets/js/search.js

Legacy aliases still accepted with deprecation notice: feature/core/redesign -> site, bulk-content -> data."""
    parser = argparse.ArgumentParser(
        description=description,
        epilog=epilog,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    g_preset = parser.add_argument_group("Presets & Handoff")
    g_preset.add_argument(
        "--preset",
        choices=["site", "ui", "data", "meta", "feature", "core", "redesign", "bulk-content"],
        metavar="{site,ui,data,meta}",
        default=None,
        help="Bundle preset: site (default), ui, data, or meta.",
    )
    g_preset.add_argument("--spec", action="store_true", help="Emit an Antigravity Handoff Spec directive instead of bash patches.")
    g_preset.add_argument("--mode", choices=["code", "spec"], default=None, help="Sibling-repo alias for --spec ('code' or 'spec').")

    g_target = parser.add_argument_group("Targeting & Content")
    g_target.add_argument("--paths", nargs="+", default=[], help="Explicit paths, prefixes, or globs (bypasses sampling & exclusions).")
    g_target.add_argument("--since", default=None, help="Only files changed since git ref, 'yesterday', or 'dirty'.")
    g_target.add_argument("--sample-limit", type=int, default=None, help="Exemplars per SAMPLING_DIRS dir (0 = all; default: 2 in site).")
    g_target.add_argument("--full-content", action="store_true", help="Emit full Markdown bodies instead of compact/parsed mode.")
    g_target.add_argument("--full-data", action="store_true", help="Include auto-generated JSON caches in full.")

    g_diag = parser.add_argument_group("Diagnostics & Telemetry")
    g_diag.add_argument("--git-history", action=argparse.BooleanOptionalAction, default=True, help="Include --no-merges git history & branch metadata. (default: on)")
    g_diag.add_argument("--diagnostics", action=argparse.BooleanOptionalAction, default=True, help="Include tools, validateContent --strict, normalize, audit, hugo_stats. (default: on)")
    g_diag.add_argument("--build-metrics", action=argparse.BooleanOptionalAction, default=False, help="Run live Hugo --templateMetrics into a temp dir. (default: off)")
    g_diag.add_argument("--icon-catalog", action=argparse.BooleanOptionalAction, default=False, help="Include full Font Awesome SVG catalog in asset_map. (default: off)")

    g_out = parser.add_argument_group("Output & Delivery")
    g_out.add_argument("-o", "--output", "--out", dest="output", default=None, help="Override output file path.")
    g_out.add_argument("--format", choices=["json", "text"], default="json", help="Output format: json (default, Python dry-runnable) or text (unescaped file blocks).")
    g_out.add_argument("--clipboard", action=argparse.BooleanOptionalAction, default=True, help="Copy output file URI to Linux clipboard. (default: on)")
    g_out.add_argument("--prompt", action=argparse.BooleanOptionalAction, default=True, help="Include system_prompt in the bundle JSON. (default: on)")
    return parser.parse_args()


def main() -> None:
    t0 = time.monotonic()
    args = parse_args()

    effective_preset = args.preset
    if effective_preset in PRESET_ALIASES:
        mapped = PRESET_ALIASES[effective_preset]
        print(f"Note: --preset {effective_preset} is deprecated; mapped to --preset {mapped}.", file=sys.stderr)
        effective_preset = mapped
    if effective_preset is None and not args.paths and not args.since:
        effective_preset = "site"

    is_spec = args.spec or (args.mode == "spec")
    rule = PRESET_RULES[effective_preset] if effective_preset else None
    since_active = bool(args.since)

    if args.full_content or since_active:
        content_mode = "full"
    elif rule:
        content_mode = rule["content_mode"]
    else:
        content_mode = "full"

    if args.sample_limit is not None:
        sample_limit = max(0, args.sample_limit)
    elif since_active:
        sample_limit = 0
    elif rule:
        sample_limit = rule["default_sample_limit"]
    else:
        sample_limit = 0

    preset_tag = effective_preset or "custom"
    default_out = f"onm_website_hugo_{preset_tag}_spec_bundle.txt" if is_spec else f"onm_website_hugo_{preset_tag}_bundle.txt"
    output_file = os.path.abspath(args.output) if args.output else os.path.join(SCRIPT_DIR, default_out)
    extra_excludes: set[str] = set()
    try:
        out_rel = os.path.relpath(output_file, SCRIPT_DIR).replace("\\", "/")
        if not out_rel.startswith(".."):
            extra_excludes.add(out_rel)
    except ValueError:
        pass

    mode_tag = "spec" if is_spec else "code"
    print(f"Building {preset_tag} bundle ({mode_tag}, content={content_mode}, sample_limit={sample_limit})...")
    git_meta = get_git_metadata(SCRIPT_DIR, extra_excludes, args.git_history, effective_preset == "meta")
    diagnostics = collect_diagnostics(SCRIPT_DIR, effective_preset, args.build_metrics) if args.diagnostics else None
    inventory = walk_repo(SCRIPT_DIR, extra_excludes)
    parsed_content = parse_all_content(SCRIPT_DIR, inventory["content_md_files"])
    content_census, entity_graph, reg_icons = build_census_and_graph(SCRIPT_DIR, parsed_content, effective_preset == "data")
    include_graphs = effective_preset in ("site", "ui", "meta")
    partial_graph = build_partial_graph(SCRIPT_DIR) if include_graphs else None
    asset_graph = build_asset_graph(SCRIPT_DIR, parsed_content) if include_graphs else None
    changed_files = get_changed_files_since(args.since, SCRIPT_DIR) if since_active else None
    selected, elided, _, total_leaves = compute_selection(inventory, parsed_content, effective_preset, args.paths, changed_files, sample_limit)
    bundled_files, by_top_dir, unbundled_paths, asset_map = assemble_files(
        inventory, parsed_content, selected, content_mode, args.full_data, since_active,
        elided, total_leaves, reg_icons, SCRIPT_DIR, args.icon_catalog,
    )
    shared_overhead = len(
        json.dumps(
            {"git": git_meta, "diagnostics": diagnostics, "content_census": content_census, "asset_map": asset_map},
            separators=(",", ":"),
        ).encode("utf-8")
    )
    repo_manifest, meta_telemetry = (
        build_meta_blocks(SCRIPT_DIR, inventory, parsed_content, reg_icons, shared_overhead)
        if effective_preset == "meta" else (None, None)
    )

    payload: dict = {
        "schema_version": 5,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generator": "generate_context.py",
        "git": git_meta,
        "options": {
            "preset": effective_preset, "is_spec": is_spec, "paths": args.paths,
            "since": args.since, "sample_limit": sample_limit, "full_content": args.full_content,
            "full_data": args.full_data, "diagnostics": args.diagnostics,
            "build_metrics": args.build_metrics, "icon_catalog": args.icon_catalog, "format": args.format,
        },
        "stats": {"bundled_files": len(bundled_files), "by_top_dir": by_top_dir, "elided_content": elided},
    }
    if diagnostics is not None:
        payload["diagnostics"] = diagnostics
    if partial_graph is not None:
        payload["partial_graph"] = partial_graph
    if asset_graph is not None:
        payload["asset_graph"] = asset_graph
    payload["content_census"] = content_census
    if entity_graph is not None:
        payload["entity_graph"] = entity_graph
    if repo_manifest is not None:
        payload["repo_manifest"] = repo_manifest
    if meta_telemetry is not None:
        payload["meta_telemetry"] = meta_telemetry
    payload["asset_map"] = asset_map
    payload["unbundled_paths"] = unbundled_paths
    payload["files"] = bundled_files
    payload["system_prompt"] = build_system_prompt(effective_preset, is_spec, git_meta, set(payload.keys())) if args.prompt else ""

    # Place system_prompt right after stats for human/LLM readability
    ordered_keys = ["schema_version", "generated_at", "generator", "git", "options", "stats", "system_prompt"]
    ordered_payload = {k: payload[k] for k in ordered_keys if k in payload}
    for k, v in payload.items():
        if k not in ordered_payload:
            ordered_payload[k] = v

    output = (
        render_text_bundle(ordered_payload)
        if args.format == "text"
        else json.dumps(ordered_payload, ensure_ascii=False, separators=(",", ":")) + "\n"
    )
    if os.path.dirname(output_file):
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(output)

    size_kb = len(output.encode("utf-8")) / 1024
    est_tokens = len(output) // 4
    elapsed_ms = int((time.monotonic() - t0) * 1000)
    clip_res = copy_file_to_clipboard(output_file) if args.clipboard else None
    print_run_summary(
        output_file, preset_tag, is_spec, content_mode, git_meta,
        len(bundled_files), elided, by_top_dir, diagnostics,
        size_kb, est_tokens, elapsed_ms, clip_res,
    )
    append_usage_log(SCRIPT_DIR, git_meta.get("branch"), effective_preset, is_spec, sys.argv[1:], len(bundled_files), size_kb, elapsed_ms)


if __name__ == "__main__":
    main()
