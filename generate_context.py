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
try:
    import tomllib
except ImportError:
    tomllib = None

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
}
EXCLUDE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".pdf", ".mp4", ".lock",
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
}
LAYOUT_EXTENSIONS = {
    ".html", ".md", ".toml", ".yaml", ".yml", ".json", ".js", ".ts",
    ".scss", ".css", ".xml", ".txt", ".mod", ".template", ".cjs", ".mjs",
}
SCRIPTING_EXTENSIONS = {".py", ".sh"}
SAMPLED_CACHE_JSON_FILES = {
    "data/fetched_issues.json": 2,
    "data/fetched_repo_meta.json": 2,
    "data/github_stars.json": 5,
    "data/site_graph.json": 1,
}
SAMPLING_DIRS = [
    "content/blog",
    "content/contributors",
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
            "AGENTS.md", "ARCHITECTURE.md", ".gitignore", "go.mod", "package.json",
            "postcss.config.js", "tailwind.config.js", ".puppeteerrc.cjs", "static/robots.txt",
        },
        "prefixes": (
            "layouts/", "archetypes/", "assets/css/", "assets/js/", "assets/og-template/",
            "config/_default/", "data/", "i18n/", "scripts/", ".github/", "content/",
        ),
        "default_sample_limit": 2,
        "content_mode": "compact",
    },
    "ui": {
        "files": {
            "AGENTS.md", "ARCHITECTURE.md", "postcss.config.js", "tailwind.config.js",
        },
        "prefixes": (
            "layouts/", "assets/css/", "assets/js/", "config/_default/", "data/", "i18n/",
        ),
        "default_sample_limit": 0,
        "content_mode": "none",
    },
    "data": {
        "files": {"AGENTS.md", "ARCHITECTURE.md"},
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
            "generate_context.py", "AGENTS.md", "ARCHITECTURE.md", ".gitignore",
            "package.json", "postcss.config.js", "tailwind.config.js",
            "config/_default/hugo.toml", "config/_default/params.toml",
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
CSS_CLASS_RE = re.compile(r"(?<![a-zA-Z0-9_-])\.([a-zA-Z_][a-zA-Z0-9_-]*)")
CSS_ASSET_STR_RE = re.compile(r'"(css/[^"]+\.css)"')
PARTIAL_CALL_RE = re.compile(r'\b(partialCached|partial)\s+"([^"]+)"')
RES_GET_RE = re.compile(r'resources\.Get\s+"([^"]+)"')
PAGE_SCRIPT_RE = re.compile(r'helpers/page-script\.html"\s+(?:"([^"]+)"|\(dict\b[^)]*?"src"\s+"([^"]+)")')
JS_IMPORT_RE = re.compile(r'(?:^|\n)\s*import\s+(?:[^\'"\n]+\s+from\s+)?[\'"]([^\'"]+)[\'"]')
STORE_SET_RE = re.compile(r'\.Store\.Set\s+"([^"]+)"')
STORE_GET_RE = re.compile(r'\.Store\.Get\s+"([^"]+)"')
HAS_SHORTCODE_RE = re.compile(r'\.HasShortcode\s+"([^"]+)"')
JS_GET_ID_RE = re.compile(r'getElementById\(\s*[\'"]([^\'"]+)[\'"]\s*\)')
JS_QUERY_RE = re.compile(r'(?:querySelector(?:All)?|closest)\(\s*([\'"])([^\n]*?)\1\s*\)')
JS_DATASET_RE = re.compile(r'\.dataset\.([a-zA-Z][a-zA-Z0-9]*)')
JS_DATASET_WRITE_RE = re.compile(r'\.dataset\.([a-zA-Z][a-zA-Z0-9]*)\s*=[^=]')
JS_GET_ATTR_RE = re.compile(r'getAttribute\(\s*[\'"](data-[a-z0-9-]+)[\'"]\s*\)')
JS_CREATE_ID_RE = re.compile(r'\.id\s*=\s*[\'"]([^\'"]+)[\'"]')
JS_CLASS_MUT_RE = re.compile(r'(?:className\s*=\s*[\'"]([^\'"]+)[\'"]|classList\.(?:add|toggle)\(([^)]+)\))')
RECENT_COMMIT_FILES_CAP = 10
SCHEMA_VERSION = 8
LAYOUT_SCAN_EXTS = (".html", ".xml", ".json", ".txt")

STACK_HEADER = (
    "STACK: Hugo (Standard v0.173.1+, v0.146+ layouts) + TailwindCSS v3 + pure PostCSS CSS (`assets/css/`) "
    "+ `js.Build` ES modules (`assets/js/`) + `css.ChromaStyles` + `transform.ToMath` + native Hugo `SearchClient`."
)
HUGO_INVARIANTS = """- Use `hugo.Data` (never `site.Data`); internal links via `site.GetPage` or `helpers/resolve-link.html` (never `relLangURL`).
- Pure CSS only in `assets/css/` (never `assets/scss/`); strict `INPUT CONTRACT` on every partial; register icons in `data/used_icons.yml`; no decorative comment blocks."""

CODE_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT (SITE / CODE MODE)

{stack_header}

RULES:
1. Deliver edits as one copy-pasteable bash command chained with `&&` (no bare `set -e`, no prose edits, no hand-written diffs).
2. Delivery format:
   - Targeted edits: one compact `python3 - <<'__PATCH_EOF__'` block (<30 KB, 1-4 line anchors, <200-col lines) asserting `count == 1` per anchor before writing.
   - New files, small files (<80 lines), or heavy rewrites (>50% changed): `cat <<'__HUGO_FILE_EOF__' > path` (with `mkdir -p` as needed) chained with `&&`.
   - Bulk content/front-matter migrations: Python 3 stdlib script (dry-run default, `--apply` to write).
   - Never overwrite an excerpted (`compact`/`sampled`/`parsed`) file wholesale without requesting the full file first.
3. Hugo invariants:
{hugo_invariants}
4. Do not propose or emit changes to `generate_context.py` outside `--preset meta`.
5. Always include verification commands (`npm run check`, `HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`, `npm run verify:build`) and end with a commit message stating WHY and GOAL."""

SPEC_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT (AGENT HANDOFF / SPEC MODE)

{stack_header}

RULES:
1. Purpose: Design, audit, or plan refactors here before handing implementation off to Antigravity (direct filesystem, Hugo build, git worktrees, and Chrome DevTools access).
2. Do NOT emit giant bash heredoc scripts, full-file dumps, or commit messages unless explicitly asked. Output:
   - Exact affected file paths, partial `INPUT CONTRACT` signatures, and frontmatter schema diffs.
   - Edge cases (dark/light mode, `partialCached` keys, `data/used_icons.yml`, caching, explicit DO NOT TOUCH boundaries).
   - Verification checklist (`npm run check`, `HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`, `npm run verify:build`, dark/light visual QA).
3. Hugo invariants:
{hugo_invariants}
4. Do not propose changes to `generate_context.py` outside `--preset meta`."""

DATA_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT (DATA / KNOWLEDGE GRAPH MODE)

{stack_header}

RULES:
1. Purpose: Knowledge-graph research, validation triage, PR preparation for hardware/software entries, and bulk frontmatter migrations.
2. Editorial & ownership guardrails:
   - **No inferred institutional ownership:** Never assign `organization` / `org_slug` to an individual-maintained software repo unless explicitly declared by the project itself.
   - Output contributor/org enrichment (e.g., ORCID, affiliation, `bio_summary`, `expertise`) as structured **candidate tables** with public source URLs and confidence notes for Antigravity reconciliation against local governance/glossary records before mutating files.
   - Cite papers with inline Markdown footnotes (`[^authorYear]`) + DOIs/arXiv links (never invent DOIs); avoid em-dashes in drafted prose.
3. For deterministic repo-wide edits, provide a Python 3 stdlib migration script (dry-run by default, `--apply` to write)."""

META_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT (META / BUNDLER & CI MODE)

{stack_header}

RULES:
1. Purpose: Audit and evolve `generate_context.py`, CI workflows, validation scripts, bundle budgets, and dead-code/perf hygiene.
2. Use `repo_manifest` to materialize a synthetic `/tmp` tree inside Python code execution to dry-run selection, exclusion, subcategory sampling, and byte-budget logic across presets before changing disk.
3. Treat synthetic `/tmp` checks as selection/budget dry-runs only; delegate real Node `scripts/lib/utils.js` YAML parsing, real `git` state, `wl-copy`/`xclip`, and live Hugo build verification to Antigravity."""


def _iter_text(base_dir: str, exts: tuple[str, ...]) -> list[tuple[str, str]]:
    if not os.path.isdir(base_dir):
        return []
    return [
        (os.path.relpath(os.path.join(r, fn), base_dir).replace("\\", "/"), Path(r, fn).read_text(encoding="utf-8", errors="replace"))
        for r, _, fs in os.walk(base_dir) for fn in sorted(fs) if fn.endswith(exts)
    ]


def _load_toml(file_path: str) -> dict:
    if tomllib is None or not os.path.isfile(file_path):
        return {}
    try:
        with open(file_path, "rb") as f:
            obj = tomllib.load(f)
        return obj if isinstance(obj, dict) else {}
    except Exception:
        return {}


def load_agents_blocks(root_dir: str) -> tuple[str, str]:
    p = os.path.join(root_dir, "AGENTS.md")
    if not os.path.isfile(p):
        return STACK_HEADER, HUGO_INVARIANTS
    txt = Path(p).read_text(encoding="utf-8", errors="replace")
    ms = re.search(r"<!--\s*AGENTS:STACK:START\s*-->([\s\S]*?)<!--\s*AGENTS:STACK:END\s*-->", txt)
    mi = re.search(r"<!--\s*AGENTS:INVARIANTS:START\s*-->([\s\S]*?)<!--\s*AGENTS:INVARIANTS:END\s*-->", txt)
    return (
        " ".join(ms.group(1).split()) if ms and ms.group(1).strip() else STACK_HEADER,
        mi.group(1).strip() if mi and mi.group(1).strip() else HUGO_INVARIANTS,
    )


def _extract_css_classes(css_dir: str) -> tuple[set[str], list[str]]:
    classes: set[str] = set()
    apply_refs: list[str] = []
    for _, raw in _iter_text(css_dir, (".css",)):
        raw = re.sub(r"\{\{[\s\S]*?\}\}|/\*[\s\S]*?\*/", "", raw)
        kept = []
        for ln in raw.splitlines():
            st = ln.strip()
            if st.startswith("@apply"):
                apply_refs.append(st)
            elif not st.startswith(("@import", "@tailwind", "@charset")):
                kept.append(ln)
        classes.update(CSS_CLASS_RE.findall(re.sub(r"url\([^)]*\)|'[^']*'|\"[^\"]*\"", "", "\n".join(kept))))
    return classes, apply_refs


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
        css_classes, apply_refs = _extract_css_classes(os.path.join(root_dir, "assets", "css"))
        parts = [*apply_refs, *(t for _, t in _iter_text(os.path.join(root_dir, "assets", "js"), (".js",)))]
        parts.extend(
            Path(root_dir, f).read_text(encoding="utf-8", errors="replace")
            for f in ("tailwind.config.js", "postcss.config.js") if os.path.isfile(os.path.join(root_dir, f))
        )
        ref_blob = "\n".join(parts)
        lay_blob = "\n".join(t for _, t in _iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS))
        cond_c, unref_c = [], []
        for c in sorted(css_classes):
            pat = rf"(?<![a-zA-Z0-9_-]){re.escape(c)}(?![a-zA-Z0-9_-])"
            if c not in stat_classes and not re.search(pat, ref_blob):
                (cond_c if re.search(pat, lay_blob) else unref_c).append(c)
        res_hs: dict = {
            "present": True, "mtime_utc": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
            "bytes": st.st_size, "status": "ok", "counts": counts,
        }
        if cond_c:
            res_hs["css_classes_conditional_in_layouts"] = cond_c[:60]
        if unref_c:
            res_hs["css_classes_unreferenced"] = unref_c[:60]
        return res_hs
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
        css_bytes = sum(os.path.getsize(p) for p in glob.glob(os.path.join(tmpdir, "css", "*.css")))
        js_bytes = sum(os.path.getsize(p) for p in glob.glob(os.path.join(tmpdir, "js", "script*.js")))
        sdir = os.path.join(tmpdir, "_search")
        s_files = sum(len(fs) for _, _, fs in os.walk(sdir)) if os.path.isdir(sdir) else 0
        s_bytes = sum(os.path.getsize(os.path.join(sr, fn)) for sr, _, fs in os.walk(sdir) for fn in fs) if os.path.isdir(sdir) else 0
        gp, lp = os.path.join(tmpdir, "graph.json"), os.path.join(tmpdir, "llms.txt")
        return {
            "exit_code": res.returncode, "build_ms": int(m_ms.group(1)) if m_ms else None,
            "path_warnings": warnings[:25], "top_templates": top_templates,
            "artifact_sizes": {
                "html_pages": html_pages, "css_bytes": css_bytes, "script_js_bytes": js_bytes,
                "search_dir_bytes": s_bytes, "search_files": s_files,
                "graph_json_bytes": os.path.getsize(gp) if os.path.isfile(gp) else 0,
                "llms_txt_bytes": os.path.getsize(lp) if os.path.isfile(lp) else 0,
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
        res = run_cmd(["node", "scripts/validateContent.js", "--strict", "--json"], root_dir, timeout=25)
        if res is not None:
            entry_vc: dict = {"exit_code": res.returncode}
            try:
                p_vc = json.loads(res.stdout)
                entry_vc["counts"] = p_vc.get("counts") or {}
                errs_vc = {k: v for k, v in (p_vc.get("errors") or {}).items() if v}
                if errs_vc:
                    entry_vc["errors"] = errs_vc
                entry_vc["warnings"] = p_vc.get("warnings") or {}
            except Exception:
                lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
                entry_vc["output"] = lines[:80]
            diag["validate_content"] = entry_vc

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
    graph_json = os.path.join(root_dir, "data", "site_graph.json")
    r_tr = run_git(["ls-files", "--error-unmatch", "data/site_graph.json"], root_dir)
    is_tracked = bool(r_tr and r_tr.returncode == 0)
    if os.path.isfile(graph_js) and shutil.which("node") and (is_tracked or os.path.isfile(graph_json)):
        res = run_cmd(["node", "scripts/buildSiteGraph.js", "--check"], root_dir, timeout=20)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["build_site_graph"] = {"exit_code": res.returncode, "tracked": is_tracked, "output": lines[:20]}
    elif os.path.isfile(graph_js):
        diag["build_site_graph"] = {"exit_code": 0, "tracked": False, "output": ["untracked build artifact (run npm run build-graph)"]}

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
                unprof = parsed.get("unprofiled_contributors") or []
                if preset in ("site", "data"):
                    entry["unprofiled_count"] = len(unprof)
                else:
                    entry["top_unprofiled"] = unprof[:40]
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


def sample_site_graph_json(content: str, max_entries: int = 1) -> tuple[str, bool]:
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
            inits, c = cap_dict(v, max_entries)
            for ik, iv in (list(inits.items()) if isinstance(inits, dict) else []):
                if isinstance(iv, dict):
                    iv2 = dict(iv)
                    for lk in ("entries", "active_entries", "past_entries"):
                        if lk in iv2:
                            iv2[lk], lc = cap_list(iv2[lk], max(1, max_entries))
                            c = c or lc
                    inits[ik] = iv2
            sampled[k], changed = inits, changed or c
        elif k == "stewardship":
            stew, c = cap_dict(v, max(1, max_entries))
            for sk, sv in (list(stew.items()) if isinstance(stew, dict) else []):
                if isinstance(sv, list):
                    stew[sk], lc = cap_list(sv, max(1, max_entries))
                    c = c or lc
            sampled[k], changed = stew, changed or c
        elif k == "contributors" and isinstance(v, dict):
            contrib_out: dict = {}
            for ck, cv in v.items():
                if ck == "by_slug":
                    bs, c = cap_dict(cv, max_entries)
                    for bk, bv in (list(bs.items()) if isinstance(bs, dict) else []):
                        if isinstance(bv, dict) and "timeline" in bv:
                            tl, lc = cap_list(bv["timeline"], max(2, max_entries))
                            bs[bk], c = {**bv, "timeline": tl}, c or lc
                    contrib_out[ck], changed = bs, changed or c
                elif ck in ("directory", "recent_spotlights", "voting_members"):
                    capped, c = cap_list(cv, max_entries)
                    if ck == "directory" and isinstance(capped, list):
                        trimmed = []
                        for row in capped:
                            if isinstance(row, dict) and isinstance(row.get("search_text"), str) and len(row["search_text"]) > 180:
                                row = {**row, "search_text": row["search_text"][:180] + "... [truncated]"}
                                c = True
                            trimmed.append(row)
                        capped = trimmed
                    contrib_out[ck] = capped
                    changed = changed or c
                else:
                    contrib_out[ck] = cv
            sampled[k] = contrib_out
        else:
            sampled[k] = v
    if not changed:
        return content, False
    return json.dumps(sampled, ensure_ascii=False, separators=(",", ":")), True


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
    media_buckets: dict[str, list[str]] = defaultdict(list)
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
                else:
                    media_buckets[f"{media_root}/{parts[0]}" if len(parts) > 1 else media_root].append(rel_path)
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
                if rel_path.startswith("static/") and rel_path.count("/") == 1:
                    media_buckets["static"].append(rel_path)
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

    media_files: dict[str, list[str]] = {}
    collapsed_assets: dict[str, str] = {}
    for bucket, count in sorted(plugin_collapsed.items()):
        collapsed_assets[bucket] = f"{count} non-code files"
    for bucket, paths in sorted(media_buckets.items()):
        if len(paths) > MEDIA_LIST_LIMIT:
            media_collapsed[bucket] += len(paths)
        else:
            media_files[bucket] = [p.removeprefix(bucket + "/") for p in sorted(paths)]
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
        "media_files": media_files,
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
    if len(parts) >= 5 and parts[1:4] == ["neuromorphic-computing", "research", "papers"]:
        return "/".join(parts[:4])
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
                if os.path.splitext(fn)[1].lower() in (".html", ".txt", ".toml", ".yml", ".yaml", ".json", ".js", ".ts"):
                    corpus_parts.append(Path(r, fn).read_text(encoding="utf-8", errors="replace"))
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
    chunks = [txt for _, txt in _iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS)]
    if not chunks:
        return {}
    hcfg = os.path.join(root_dir, "config", "_default", "hugo.toml")
    if os.path.isfile(hcfg):
        chunks.append(Path(hcfg).read_text(encoding="utf-8", errors="replace"))
    skip = {"validateContent.js", "normalizeContent.js"}
    chunks.extend(txt for rel, txt in _iter_text(os.path.join(root_dir, "scripts"), (".js",)) if rel not in skip and not rel.startswith(("lib/validators/", "tests/")))
    blob = "\n".join(chunks)
    unread: dict[str, int] = {}
    for k, cnt in all_fm_keys.most_common():
        if k in HUGO_BUILTIN_FM_KEYS:
            continue
        if not re.search(rf"(?<![a-zA-Z0-9_-]){re.escape(k)}(?![a-zA-Z0-9_-])", blob):
            unread[k] = cnt
    return unread


def _parse_hugo_call_args(expr: str) -> list[str]:
    tokens, buf, depth, quote, i = [], "", 0, None, 0
    while i < len(expr):
        ch = expr[i]
        if quote:
            buf += ch
            if ch == "\\" and i + 1 < len(expr):
                i += 1
                buf += expr[i]
            elif ch == quote:
                quote = None
        elif ch in ('"', "`"):
            quote, buf = ch, buf + ch
        elif ch == "(":
            depth, buf = depth + 1, buf + ch
        elif ch == ")":
            if depth == 0:
                break
            depth, buf = depth - 1, buf + ch
        elif ch == "|" and depth == 0:
            break
        elif ch.isspace() and depth == 0:
            if buf:
                tokens.append(buf)
                buf = ""
        else:
            buf += ch
        i += 1
    return [*tokens, buf] if buf else tokens


def _normalize_cache_key(args: list[str]) -> str:
    if len(args) <= 1:
        return "site"
    raw = " ".join(args[1:])
    if "RelPermalink" in raw or "$cacheKey" in raw:
        return "per-page (.RelPermalink)"
    return "per-key (literal)" if (raw.startswith('"') and raw.endswith('"')) else raw


def _reachable_partials(seed_partials: set[str], partial_graph: dict | None) -> set[str]:
    pmap = (partial_graph or {}).get("partials") or {}
    seen, stack = set(), list(seed_partials)
    while stack:
        cur = stack.pop()
        if cur not in seen:
            seen.add(cur)
            stack.extend(n for n in (pmap.get(cur) or {}).get("calls") or () if n not in seen)
    return seen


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
            req_p, opt_p = [], []
            m_hdr = re.search(r"\{\{-?\s*/\*([\s\S]*?)\*/\s*-?\}\}", txt)
            if m_hdr:
                for ln in m_hdr.group(1).splitlines():
                    km = re.match(r"^(\.|[a-zA-Z0-9_]+)\s+\([^)]+\)\s*(required|optional)?", ln.strip())
                    if km:
                        (req_p if km.group(2) == "required" else opt_p).append(km.group(1))
            partials[key] = {
                "cache_keys": set(),
                "output": m_out.group(1).strip() if m_out else None,
                "params": {"required": req_p, "optional": opt_p} if (req_p or opt_p) else None,
                "calls": set(),
                "called_by": set(),
            }
    layout_texts, shortcodes, render_hooks = {}, {}, {}
    for rel_l, txt in _iter_text(layouts_dir, LAYOUT_SCAN_EXTS):
        layout_texts[rel_l] = txt
        caller_p = rel_l.removeprefix("_partials/") if rel_l.startswith("_partials/") else None
        local_calls: set[str] = set()
        for m in PARTIAL_CALL_RE.finditer(txt):
            kind, raw_tgt = m.group(1), m.group(2)
            tgt = raw_tgt if raw_tgt.endswith(".html") else f"{raw_tgt}.html"
            if tgt in partials:
                if kind == "partialCached":
                    end_i = txt.find("}}", m.end())
                    tail = txt[m.end():end_i if end_i != -1 else m.end() + 160].rstrip("- \t\n")
                    partials[tgt]["cache_keys"].add(_normalize_cache_key(_parse_hugo_call_args(tail)))
                partials[tgt]["called_by"].add(rel_l)
                local_calls.add(tgt)
                if caller_p in partials:
                    partials[caller_p]["calls"].add(tgt)
        if rel_l.startswith(("_shortcodes/", "_markup/")):
            s_sets = sorted(set(STORE_SET_RE.findall(txt)))
            rec_x = {k: v for k, v in (("calls", sorted(local_calls)), ("store_sets", s_sets)) if v}
            if rec_x:
                (shortcodes if rel_l.startswith("_shortcodes/") else render_hooks)[rel_l.split("/", 1)[1]] = rec_x
    for key, rec in sorted(partials.items()):
        if not rec["called_by"]:
            for rel_l, txt in layout_texts.items():
                if f'"{key}"' in txt and rel_l != f"_partials/{key}":
                    rec["called_by"].add(rel_l)
                    cp = rel_l.removeprefix("_partials/") if rel_l.startswith("_partials/") else ""
                    if cp in partials:
                        partials[cp]["calls"].add(key)
    out_partials, unreferenced = {}, []
    for key, rec in sorted(partials.items()):
        callers, cks = sorted(rec["called_by"]), sorted(rec["cache_keys"])
        out_partials[key] = {
            k: v for k, v in (
                ("called_by", callers), ("cached", cks[0] if len(cks) == 1 else cks),
                ("params", rec["params"]), ("calls", sorted(rec["calls"])), ("output", rec["output"]),
            ) if v
        }
        if not callers:
            unreferenced.append(key)
    res: dict = {"total_partials": len(out_partials), "partials": out_partials}
    if shortcodes:
        res["shortcodes"] = shortcodes
    if render_hooks:
        res["render_hooks"] = render_hooks
    if unreferenced:
        res["unreferenced"] = unreferenced
    return res


def build_asset_graph(root_dir: str, parsed_content: dict[str, dict]) -> dict:
    style_p = os.path.join(root_dir, "layouts", "_partials", "essentials", "style.html")
    css_pipeline: list[str] = []
    if os.path.isfile(style_p):
        for cp in CSS_ASSET_STR_RE.findall(Path(style_p).read_text(encoding="utf-8", errors="replace")):
            if cp not in ("css/style.css", "css/tokens.rendered.css") and cp not in css_pipeline:
                css_pipeline.append(cp)
    if os.path.isfile(os.path.join(root_dir, "layouts", "_partials", "helpers", "chroma-styles.html")):
        css_pipeline.append("css/chroma.css (css.ChromaStyles)")
    script_p = os.path.join(root_dir, "layouts", "_partials", "essentials", "script.html")
    js_global = [x for x in RES_GET_RE.findall(Path(script_p).read_text(encoding="utf-8", errors="replace")) if x.startswith(("js/", "plugins/"))] if os.path.isfile(script_p) else []
    js_page_scoped: dict[str, list[str]] = defaultdict(list)
    ref_blobs: list[str] = []
    for rel, txt in _iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS):
        ref_blobs.append(txt)
        for m1, m2 in PAGE_SCRIPT_RE.findall(txt):
            if (jp := m1 or m2):
                js_page_scoped[jp].append(f"layouts/{rel}")
    js_imports: dict[str, list[str]] = {}
    for rel, txt in _iter_text(os.path.join(root_dir, "assets", "js"), (".js",)):
        ref_blobs.append(txt)
        rel_js = f"js/{rel}"
        imps = [os.path.normpath(os.path.join(os.path.dirname(rel_js), s)).replace("\\", "/") if s.startswith(".") else s for s in JS_IMPORT_RE.findall(txt)]
        if imps:
            js_imports[rel_js] = imps
    pc_p = os.path.join(root_dir, "postcss.config.js")
    if os.path.isfile(pc_p):
        ref_blobs.append(Path(pc_p).read_text(encoding="utf-8", errors="replace"))
    ref_blobs.extend(info["raw_content"] for info in parsed_content.values())
    css_classes, apply_refs = _extract_css_classes(os.path.join(root_dir, "assets", "css"))
    ref_blob = "\n".join(ref_blobs + apply_refs)
    ignore = {"dark", "group", "prose", "not-prose", "hover", "focus", "active", "visible", "hidden", "reverse", "footnote-ref", "footnote-backref"}
    unused_css = sorted(c for c in css_classes if c not in ignore and not re.search(rf"(?<![a-zA-Z0-9_-]){re.escape(c)}(?![a-zA-Z0-9_-])", ref_blob))
    return {
        "css_pipeline": css_pipeline, "js_global": js_global, "js_imports": dict(sorted(js_imports.items())),
        "js_page_scoped": {k: sorted(set(v)) for k, v in sorted(js_page_scoped.items())},
        "unused_css_classes": unused_css[:40],
    }


def build_store_flags(root_dir: str, partial_graph: dict | None = None) -> dict:
    layout_map = dict(_iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS))
    if not layout_map:
        return {}
    sets, gets, head_gets, shortcodes = defaultdict(set), defaultdict(set), set(), []
    pre_head_sets: dict[str, set[str]] = defaultdict(set)
    head_seeds: set[str] = {"essentials/head.html"}
    for rel, txt in layout_map.items():
        if (m_pre := re.search(r'\{\{\s*define\s+"pre_head"\s*\}\}([\s\S]*?)\{\{\s*end\s*\}\}', txt)):
            for k in STORE_SET_RE.findall(m_pre.group(1)):
                pre_head_sets[k].add(rel)
        for k in STORE_SET_RE.findall(txt):
            sets[k].add(rel)
        for k in STORE_GET_RE.findall(txt):
            gets[k].add(rel)
        if rel == "baseof.html":
            hp = txt.split("</head>", 1)[0]
            head_gets.update(STORE_GET_RE.findall(hp))
            head_seeds.update(t if t.endswith(".html") else f"{t}.html" for _, t in PARTIAL_CALL_RE.findall(hp))
            shortcodes = sorted(set(HAS_SHORTCODE_RE.findall(txt)))
    head_rel_set = {f"_partials/{p}" for p in _reachable_partials(head_seeds, partial_graph)}
    for hr in head_rel_set:
        if hr in layout_map:
            head_gets.update(STORE_GET_RE.findall(layout_map[hr]))
    flags, warnings = {}, []
    for k in sorted(set(sets) | set(gets)):
        s_list, g_list = sorted(sets.get(k, ())), sorted(gets.get(k, ()))
        flags[k] = {"set_in": s_list, "get_in": g_list}
        if k in head_gets:
            flags[k]["read_in_head"] = True
            for src in s_list:
                if not src.startswith(("_markup/", "_shortcodes/")) and src not in head_rel_set and src not in pre_head_sets.get(k, set()):
                    warnings.append(f"{k}: read in <head> but set in {src} (runs after <head>)")
        if not s_list:
            warnings.append(f"{k}: read via .Store.Get but never set")
        if not g_list:
            warnings.append(f"{k}: set via .Store.Set but never read")
    out: dict = {"flags": flags}
    if shortcodes:
        out["baseof_has_shortcode"] = shortcodes
    if warnings:
        out["warnings"] = warnings
    return out


def _camel_to_kebab(name: str) -> str:
    return re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", name).lower()


def build_dom_bindings(root_dir: str, asset_graph: dict | None = None, partial_graph: dict | None = None) -> dict:
    layout_texts = dict(_iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS))
    js_files = [(f"js/{rel}", txt) for rel, txt in _iter_text(os.path.join(root_dir, "assets", "js"), (".js",))]
    if not layout_texts or not js_files:
        return {}
    js_ids, js_cls, js_data = set(), set(), set()
    for _, txt in js_files:
        js_ids.update(JS_CREATE_ID_RE.findall(txt))
        for ds_w in JS_DATASET_WRITE_RE.findall(txt):
            js_data.add(f"data-{_camel_to_kebab(ds_w)}")
        for cn, cl in JS_CLASS_MUT_RE.findall(txt):
            js_cls.update(cn.split() if cn else [])
            js_cls.update(re.findall(r'[\'"]([a-zA-Z0-9_-]+)[\'"]', cl) if cl else [])
    by_js, unmatched = {}, []
    page_scoped = (asset_graph or {}).get("js_page_scoped") or {}
    for js_rel, txt in js_files:
        ids, data_attrs, classes = set(JS_GET_ID_RE.findall(txt)), set(), set()
        for ds_k in JS_DATASET_RE.findall(txt):
            da = f"data-{_camel_to_kebab(ds_k)}"
            if da not in js_data:
                data_attrs.add(da)
        for _, sel in JS_QUERY_RE.findall(txt):
            ids.update(re.findall(r"#([a-zA-Z_][a-zA-Z0-9_-]*)", sel))
            data_attrs.update(re.findall(r"\[(data-[a-z0-9-]+)", sel))
            classes.update(re.findall(r"\.([a-zA-Z_][a-zA-Z0-9_-]*)", sel))
        opt_attrs = {da for da in JS_GET_ATTR_RE.findall(txt) if da not in js_data and da not in data_attrs}
        tpls: set[str] = set()
        for eid in sorted(ids):
            hits = [p for p, t in layout_texts.items() if f'id="{eid}"' in t or f"id='{eid}'" in t or (eid == "TableOfContents" and ".TableOfContents" in t)]
            tpls.update(hits)
            if not hits and eid not in js_ids:
                unmatched.append(f"{js_rel}: #{eid}")
        for da in sorted(data_attrs):
            da_pat = re.compile(rf"(?<![a-zA-Z0-9_-]){re.escape(da)}(?![a-zA-Z0-9_-])")
            hits = [p for p, t in layout_texts.items() if da_pat.search(t)]
            tpls.update(hits)
            if not hits:
                unmatched.append(f"{js_rel}: [{da}]")
        for da in sorted(opt_attrs):
            da_pat = re.compile(rf"(?<![a-zA-Z0-9_-]){re.escape(da)}(?![a-zA-Z0-9_-])")
            if (hits := [p for p, t in layout_texts.items() if da_pat.search(t)]):
                data_attrs.add(da)
                tpls.update(hits)
        for cls in sorted(classes):
            pat = re.compile(rf"(?<![a-zA-Z0-9_-]){re.escape(cls)}(?![a-zA-Z0-9_-])")
            hits = [p for p, t in layout_texts.items() if pat.search(t)]
            tpls.update(hits)
            if not hits and cls not in js_cls:
                unmatched.append(f"{js_rel}: .{cls}")
        scoped_norm = [p.removeprefix("layouts/") for p in (page_scoped.get(js_rel) or [])]
        restrict = bool(scoped_norm) and "baseof.html" not in scoped_norm and not any(p.startswith("_partials/") for p in scoped_norm)
        rec = {k: sorted(v) for k, v in (("ids", ids), ("data_attrs", data_attrs), ("classes", classes)) if v}
        if rec:
            if restrict:
                seeds = {t if t.endswith(".html") else f"{t}.html" for s in scoped_norm for _, t in PARTIAL_CALL_RE.findall(layout_texts.get(s, ""))}
                reach = {f"_partials/{p}" for p in _reachable_partials(seeds, partial_graph)}
                rec["templates"] = sorted([p for p in tpls if p in scoped_norm or p in reach] or tpls)
                rec["page_scoped_to"] = scoped_norm
            else:
                rec["templates"] = sorted(tpls)
            by_js[js_rel] = rec
    out: dict = {"by_js_file": by_js}
    if unmatched:
        out["unmatched_js_selectors"] = sorted(unmatched)
    return out


def _collect_person_refs_from_fm(fm: dict) -> list[str]:
    refs: list[str] = []
    for fk in ("author", "maintainer", "maintainers"):
        v = fm.get(fk)
        for x in (v if isinstance(v, list) else ([v] if v else [])):
            if isinstance(x, str) and x.strip():
                refs.append(x.strip())
    for cr in (fm.get("production_credits") if isinstance(fm.get("production_credits"), list) else []):
        if isinstance(cr, dict) and cr.get("name"):
            refs.append(str(cr["name"]).strip())
    for ct in (fm.get("contributors") if isinstance(fm.get("contributors"), list) else []):
        if isinstance(ct, dict) and (ct.get("slug") or ct.get("name")):
            refs.append(str(ct.get("slug") or ct.get("name")).strip())
    return refs


def build_census_and_graph(
    root_dir: str, parsed_content: dict[str, dict], include_graph: bool, include_manifest: bool = False,
) -> tuple[dict, dict | None, dict | None, list[tuple[str, str]]]:
    by_section: dict[str, dict] = {}
    sc_dir = os.path.join(root_dir, "layouts", "_shortcodes")
    defined_sc = sorted(os.path.splitext(f)[0] for f in os.listdir(sc_dir) if f.endswith((".html", ".md"))) if os.path.isdir(sc_dir) else []
    sc_usage: dict[str, dict] = {s: {"files": 0, "uses": 0, "samples": []} for s in defined_sc}
    schema_dep = [str(d["key"]).strip() for d in (_load_toml(os.path.join(root_dir, "data", "schema.toml")).get("deprecated_keys") or []) if isinstance(d, dict) and d.get("key")]
    legacy_keys = tuple(dict.fromkeys([*LEGACY_FM_KEYS, *schema_dep]))
    legacy_hits: dict[str, list[str]] = {k: [] for k in legacy_keys}
    opt_hits: dict[str, list[str]] = {k: [] for k in OPTIONAL_FM_KEYS}
    all_fm_keys: Counter = Counter()
    content_icons: set[str] = set()
    sup_orgs, sup_sw, partner_count = set(), set(), 0
    for items in _load_toml(os.path.join(root_dir, "data", "supporters.toml")).values():
        for it in (items if isinstance(items, list) else []):
            if isinstance(it, dict):
                partner_count += 1
                if it.get("org_slug"):
                    sup_orgs.add(str(it["org_slug"]).strip())
                if it.get("slug"):
                    sup_sw.add(str(it["slug"]).strip())
    contributors: dict[str, dict] = {}
    organizations: dict[str, dict] = {
        str(o["slug"]).strip(): {
            "name": o.get("name"), "kind": o.get("kind"), "website": o.get("website"),
            "aliases": o.get("aliases") or [], "is_supporter": str(o["slug"]).strip() in sup_orgs,
            "hardware_slugs": [], "software_slugs": [], "contributor_slugs": [],
        }
        for o in (_load_toml(os.path.join(root_dir, "data", "organizations.toml")).get("organizations") or [])
        if isinstance(o, dict) and o.get("slug")
    }
    hardware: dict[str, dict] = {}
    software: dict[str, dict] = {}
    initiatives_man: dict[str, dict] = {}
    volunteers_man: dict[str, dict] = {}
    raw_person_refs: list[tuple[str, str]] = []
    hw_linked = sw_linked = contrib_orcid = contrib_affil = contrib_org = 0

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
        for lk in legacy_keys:
            if _has_nonempty_key(fm, lk):
                legacy_hits[lk].append(rel)
        for ok in OPTIONAL_FM_KEYS:
            if _has_nonempty_key(fm, ok):
                opt_hits[ok].append(rel)

        if not is_branch and fm.get("draft") is not True:
            for pr in _collect_person_refs_from_fm(fm):
                raw_person_refs.append((pr, rel))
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
            c_org = str(fm.get("org_slug") or "").strip() or None
            if c_org:
                contrib_org += 1
            contributors[slug] = {
                "title": fm.get("title"), "role": fm.get("role"), "affiliation": fm.get("affiliation"),
                "org_slug": c_org, "has_bio_summary": bool(fm.get("bio_summary")), "expertise": fm.get("expertise") or [],
                "has_image": bool(fm.get("image")), "lastmod": str(fm.get("lastmod")) if fm.get("lastmod") else None,
                "social_domains": sorted(set(domains)), "has_orcid": has_orcid,
            }
        elif rel.startswith("content/neuromorphic-computing/hardware/"):
            org_obj = fm.get("organization")
            raw_slug = fm.get("org_slug") or (org_obj.get("org_slug") if isinstance(org_obj, dict) else None)
            org_slug = str(raw_slug).strip() if raw_slug else None
            if org_slug:
                hw_linked += 1
            org_name = organizations[org_slug]["name"] if org_slug in organizations else (org_obj.get("org_name") or org_obj.get("name") if isinstance(org_obj, dict) else None)
            prod = fm.get("product") if isinstance(fm.get("product"), dict) else {}
            hardware[slug] = {
                "title": fm.get("title"), "org_name": org_name, "org_slug": org_slug,
                "release_year": prod.get("release_year") or fm.get("release_year"),
                "chip_type": prod.get("chip_type") or fm.get("chip_type"), "software_tags": fm.get("software_tags") or [],
            }
        elif rel.startswith("content/neuromorphic-computing/software/"):
            raw_os = fm.get("org_slug") or fm.get("organization")
            if isinstance(raw_os, list):
                org_slugs = [str(x).strip() for x in raw_os if str(x).strip()]
            elif isinstance(raw_os, dict):
                v = raw_os.get("org_slug") or raw_os.get("slug")
                org_slugs = [str(v).strip()] if v else []
            elif isinstance(raw_os, str) and raw_os.strip():
                org_slugs = [raw_os.strip()]
            else:
                org_slugs = []
            if org_slugs:
                sw_linked += 1
            raw_m = fm.get("maintainer") or fm.get("maintainers") or fm.get("author") or []
            maint_list = raw_m if isinstance(raw_m, list) else [raw_m]
            parts = rel[len("content/neuromorphic-computing/software/"):].split("/")
            software[slug] = {
                "title": fm.get("title"), "home_category": parts[0] if len(parts) >= 3 else "",
                "secondary_categories": fm.get("secondary_categories") or [], "org_slugs": org_slugs,
                "is_supporter": slug in sup_sw, "maintainers": [str(m).strip() for m in maint_list if str(m).strip()],
                "hardware_tags": fm.get("hardware_tags") or [], "source_code": fm.get("source_code") or fm.get("repo"),
                "supports_NIR": bool(fm.get("supports_NIR")), "supports_hardware": bool(fm.get("supports_hardware")),
            }
        elif rel.startswith("content/neuromorphic-computing/initiatives/") and fm.get("draft") is not True:
            initiatives_man[slug] = {"title": fm.get("title"), "status": fm.get("status")}
        elif rel.startswith("content/volunteer-opportunities/") and fm.get("draft") is not True:
            volunteers_man[slug] = {"title": fm.get("title"), "inits": fm.get("initiative_tags") or []}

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
            "contributors_with_org_slug": contrib_org,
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
            for oslug in s.get("org_slugs") or []:
                (organizations[oslug]["software_slugs"].append(sslug) if oslug in organizations else dangling.add(f"software:{sslug}->{oslug}"))
        for cslug, c in contributors.items():
            if (oslug := c.get("org_slug")):
                (organizations[oslug]["contributor_slugs"].append(cslug) if oslug in organizations else dangling.add(f"contributor:{cslug}->{oslug}"))
        for o in organizations.values():
            o["hardware_slugs"].sort(); o["software_slugs"].sort(); o["contributor_slugs"].sort()
        graph = {
            "contributors": dict(sorted(contributors.items())), "organizations": dict(sorted(organizations.items())),
            "hardware": dict(sorted(hardware.items())), "software": dict(sorted(software.items())),
            "coverage_gaps": {
                "hardware_missing_org_slug": sorted(k for k, v in hardware.items() if not v.get("org_slug")),
                "software_missing_org_slug": sorted(k for k, v in software.items() if not v.get("org_slugs")),
                "contributors_missing_orcid": {
                    "count": sum(1 for v in contributors.values() if not v.get("has_orcid")),
                    "slugs": sorted(k for k, v in contributors.items() if not v.get("has_orcid")),
                },
                "contributors_missing_role_or_affiliation": sum(1 for v in contributors.values() if not (v.get("role") and v.get("affiliation"))),
                "dangling_org_refs": sorted(dangling),
            },
        }
    manifest: dict | None = None
    if include_manifest:
        known_c = set(contributors) | {str(v.get("title") or "").strip().lower() for v in contributors.values() if v.get("title")}
        known_o = set(organizations)
        for o in organizations.values():
            if o.get("name"):
                known_o.add(str(o["name"]).strip().lower())
            for al in o.get("aliases") or []:
                known_o.add(str(al).strip().lower())
        unmatched_map: dict[str, list[str]] = defaultdict(list)
        for pref, rpath in raw_person_refs:
            if pref not in known_c and pref.lower() not in known_c and pref not in known_o and pref.lower() not in known_o:
                unmatched_map[pref].append(rpath)
        ev_types = [
            {"id": et.get("id"), "section": et.get("section"), "leaf_events": et.get("has_leaf_events", True)}
            for et in (_load_toml(os.path.join(root_dir, "data", "event-types.toml")).get("event_types") or []) if isinstance(et, dict)
        ]
        manifest = {
            "organizations": {k: v.get("name") for k, v in sorted(organizations.items())},
            "contributors": {k: v.get("title") for k, v in sorted(contributors.items())},
            "hardware": {k: {"title": v.get("title"), "org": v.get("org_slug"), "chip": v.get("chip_type")} for k, v in sorted(hardware.items())},
            "software": {k: {"title": v.get("title"), "cat": v.get("home_category"), "org": v.get("org_slugs"), "hw": v.get("hardware_tags")} for k, v in sorted(software.items())},
            "initiatives": dict(sorted(initiatives_man.items())),
            "volunteer_opportunities": dict(sorted(volunteers_man.items())),
            "event_types": ev_types,
            "unmatched_person_refs": [
                {"ref": r, "count": len(fs), "files": sorted(set(fs))[:3]}
                for r, fs in sorted(unmatched_map.items(), key=lambda kv: (-len(kv[1]), kv[0].lower()))[:50]
            ],
        }
    return census, graph, manifest, reg_icons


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
    include_scripts: bool = True,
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
            if not include_scripts and rel_path.startswith("scripts/"):
                continue
            is_bundler = (rel_path == "generate_context.py")
            if rel_path in EXCLUDE_BUNDLE_PATHS or GOOGLE_VERIFY_RE.match(rel_path):
                continue
            if is_blog_comp:
                continue
            if ext in SCRIPTING_EXTENSIONS and not (rel_path.startswith("scripts/") or is_bundler):
                continue
            preset_explicit = bool(preset and rel_path in PRESET_RULES[preset]["files"])
            if not preset_explicit and ext not in LAYOUT_EXTENSIONS and ext not in SCRIPTING_EXTENSIONS:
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
    collapse_unbundled: bool = False,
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
                    is_oversized_index = is_content_md and not is_leaf_md and len(raw_content) > 8000
                    if content_mode == "compact" and (is_leaf_md or is_oversized_index) and not explicit_hit:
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
                                mode, note = "sampled", f"sampled: compiled site_graph.json capped at {pluralize(max_k, 'entry', 'entries')} per collection (--full-data for full)"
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
    if collapse_unbundled:
        top_counts: Counter = Counter()
        for rel_path in sorted(inventory["text_files"]):
            if rel_path in selected_set:
                continue
            top_dir = rel_path.split("/", 1)[0] if "/" in rel_path else "(root)"
            top_counts[top_dir] += 1
        unbundled = [
            f"{top}/... ({cnt} {pluralize(cnt, 'file')} omitted)" if top != "(root)" else f"(root files): {cnt} omitted"
            for top, cnt in sorted(top_counts.items())
        ]
    else:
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
        "media_files": inventory["media_files"],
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


def _script_writes_data_file(stxt: str, fn: str) -> bool:
    if fn not in stxt or "writeFile" not in stxt:
        return False
    return bool(re.search(rf"writeFile\([^\n]*{re.escape(fn)}", stxt)) or any(
        re.search(rf"\b{re.escape(v)}\b\s*=[^\n]*{re.escape(fn)}", stxt)
        for v in re.findall(r"writeFile\(\s*([A-Za-z0-9_]+)\s*,", stxt)
    )


def build_data_bindings(root_dir: str) -> dict:
    data_dir = os.path.join(root_dir, "data")
    if not os.path.isdir(data_dir):
        return {}
    layouts = _iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS)
    css_f = _iter_text(os.path.join(root_dir, "assets", "css"), (".css",))
    scripts = [(r, t) for r, t in _iter_text(os.path.join(root_dir, "scripts"), (".js",)) if not r.startswith("tests/")]
    tw_p = os.path.join(root_dir, "tailwind.config.js")
    tw_txt = Path(tw_p).read_text(encoding="utf-8", errors="replace") if os.path.isfile(tw_p) else ""
    out: dict[str, dict] = {}
    for fn in sorted(os.listdir(data_dir)):
        if not fn.endswith((".toml", ".json", ".yml", ".yaml")):
            continue
        stem, rel_d = os.path.splitext(fn)[0], f"data/{fn}"
        prods = [f"scripts/{r}" for r, t in scripts if not r.startswith("lib/validators/") and _script_writes_data_file(t, fn)]
        pat_l = rf'hugo\.Data\.{re.escape(stem)}\b|index\s+hugo\.Data\s+"{re.escape(stem)}"'
        l_c = sorted(r for r, t in layouts if re.search(pat_l, t))
        c_c = [f"assets/css/{r}" for r, t in css_f if re.search(rf"hugo\.Data\.{re.escape(stem)}\b", t)]
        if rel_d in tw_txt:
            c_c.append("tailwind.config.js")
        s_c = sorted(f"scripts/{r}" for r, t in scripts if fn in t and f"scripts/{r}" not in prods)
        rec: dict = {"producer": prods[0] if len(prods) == 1 else (prods or "hand-authored")}
        for rk, rv in (("layouts", l_c), ("styles_config", sorted(c_c)), ("scripts", s_c)):
            if rv:
                rec[rk] = rv
        out[rel_d] = rec
    return out


def build_schema_drift_matrix(root_dir: str, content_census: dict) -> dict:
    archetypes: dict[str, dict] = {}
    arch_dir = Path(root_dir, "archetypes")
    if arch_dir.is_dir():
        for p in sorted(arch_dir.glob("*.md")):
            fm_raw, _ = split_frontmatter(p.read_text(encoding="utf-8", errors="replace"))
            act, opt = [], []
            for ln in fm_raw.splitlines()[1:-1]:
                if (ma := re.match(r"^([A-Za-z0-9_-]+)\s*:", ln)):
                    act.append(ma.group(1))
                elif (mo := re.match(r"^#\s?([a-z][a-zA-Z0-9_-]*)\s*:", ln)):
                    opt.append(mo.group(1))
            archetypes[p.stem] = {"default_keys": act, "commented_keys": opt}
    issue_templates: dict[str, list[str]] = {}
    it_dir = Path(root_dir, ".github", "ISSUE_TEMPLATE")
    if it_dir.is_dir():
        for p in sorted(it_dir.glob("*.yml")):
            issue_templates[p.name] = re.findall(r"^\s*id:\s*([A-Za-z0-9_-]+)", p.read_text(encoding="utf-8", errors="replace"), re.M)
    ui_blob = "\n".join(txt for _, txt in _iter_text(os.path.join(root_dir, "layouts"), (".html",)))
    hcfg_p = os.path.join(root_dir, "config", "_default", "hugo.toml")
    hcfg_txt = Path(hcfg_p).read_text(encoding="utf-8", errors="replace") if os.path.isfile(hcfg_p) else ""
    hcfg = _load_toml(hcfg_p)
    search_fields = sorted(((hcfg.get("search") or {}).get("fields") or {}).keys())
    sg_js = "\n".join(
        t for r, t in _iter_text(os.path.join(root_dir, "scripts"), (".js",))
        if r in ("buildSiteGraph.js", "lib/graphHelpers.js")
    )
    kg_p = os.path.join(root_dir, "layouts", "home.KnowledgeGraph.json")
    kg_txt = Path(kg_p).read_text(encoding="utf-8", errors="replace") if os.path.isfile(kg_p) else ""
    skip = {
        "title", "linkTitle", "description", "date", "lastmod", "draft", "aliases", "url",
        "slug", "weight", "cascade", "layout", "type", "sitemap", "outputs", "keywords", "summary",
    }
    ckeys: dict[str, int] = {}
    for sr in (content_census.get("by_section") or {}).values():
        for k, cnt in (sr.get("fm_keys") or {}).items():
            ckeys[k] = ckeys.get(k, 0) + int(cnt)
    compiled_only, unref_ui_search = {}, {}
    for k, cnt in sorted(ckeys.items()):
        pat = rf"(?<![a-zA-Z0-9_-]){re.escape(k)}(?![a-zA-Z0-9_-])"
        if k in skip or re.search(pat, ui_blob):
            continue
        blobs = (("buildSiteGraph.js", sg_js), ("hugo.toml", hcfg_txt), ("home.KnowledgeGraph.json", kg_txt))
        rds = [lb for lb, bl in blobs if re.search(pat, bl)]
        tgt = compiled_only if any(r in ("buildSiteGraph.js", "hugo.toml") for r in rds) else unref_ui_search
        tgt[k] = {"count": cnt, "read_by": rds}
    schema = _load_toml(os.path.join(root_dir, "data", "schema.toml"))
    ev_types = _load_toml(os.path.join(root_dir, "data", "event-types.toml")).get("event_types") or []
    s2a = {
        f"content/{str(s['section']).strip('/')}": str(s["type"]).strip()
        for s in (schema.get("section_cascades") or []) if isinstance(s, dict) and s.get("section") and s.get("type")
    }
    for e in ev_types:
        if isinstance(e, dict) and e.get("section") and e.get("id") and e.get("has_leaf_events", True):
            s2a[f"content/{str(e['section']).strip('/')}"] = str(e["id"]).strip()
    s2a.update({f"content/{d}": d for d in ("blog", "contributors", "volunteer-opportunities")})
    ign = {"cascade", "type", "aliases", "noindex", "glossary", "maintainers", "icon", "linkTitle", "weight", "layout"}
    arch_drift = {}
    for sec, an in sorted(s2a.items()):
        sr, ar = (content_census.get("by_section") or {}).get(sec), archetypes.get(an)
        if not sr or not ar:
            continue
        used = set((sr.get("fm_keys") or {}).keys()) - ign
        miss = sorted(used - (set(ar["default_keys"]) | set(ar["commented_keys"])))
        unused = sorted(set(ar["default_keys"]) - used)
        if miss or unused:
            arch_drift[an] = {k: v for k, v in (("in_content_not_archetype", miss), ("arch_default_unused", unused)) if v}
    unpop = sorted(k for k, rec in (content_census.get("optional_key_hits") or {}).items() if (rec.get("count") or 0) == 0)
    return {
        "archetypes": archetypes, "archetype_drift": arch_drift, "issue_templates": issue_templates,
        "search_fields": search_fields, "compiled_or_indexed_only_keys": compiled_only,
        "unreferenced_in_ui_and_search": unref_ui_search, "unpopulated_optional_keys": unpop,
    }


def build_route_map(root_dir: str, parsed_content: dict[str, dict], partial_graph: dict | None = None) -> dict:
    hcfg = _load_toml(os.path.join(root_dir, "config", "_default", "hugo.toml"))
    redirs = _load_toml(os.path.join(root_dir, "data", "redirects.toml")).get("redirects") or []
    ev_types = _load_toml(os.path.join(root_dir, "data", "event-types.toml")).get("event_types") or []
    schema = _load_toml(os.path.join(root_dir, "data", "schema.toml"))
    cas_sec = {str(sc.get("section", "")).strip("/"): str(sc.get("type", "")).strip() for sc in (schema.get("section_cascades") or []) if isinstance(sc, dict)}
    for et in ev_types:
        if isinstance(et, dict) and et.get("section") and et.get("id") and et.get("has_leaf_events", True):
            cas_sec[str(et["section"]).strip("/")] = str(et["id"]).strip()
    permalinks = {
        f"{str(pm['target'].get('path') or '').strip('/')} ({pm['target'].get('kind') or ''})": str(pm.get("pattern") or "")
        for pm in (hcfg.get("permalinks") or []) if isinstance(pm, dict) and isinstance(pm.get("target"), dict) and pm.get("pattern")
    }
    sc_map: dict[str, str] = {}
    for cas in (hcfg.get("cascade") or []):
        if isinstance(cas, dict):
            sc = (cas.get("params") or {}).get("search_category")
            rt = str((cas.get("target") or {}).get("path") or "").strip()
            if sc and rt:
                for part in (rt[1:-1] if rt.startswith("{") and rt.endswith("}") else rt).split(","):
                    if (p := part.strip().removesuffix("/**").strip("/")):
                        sc_map[p] = str(sc)
    lay_txt = dict(_iter_text(os.path.join(root_dir, "layouts"), LAYOUT_SCAN_EXTS))
    jmap = {"contributors": "structured-markup/contributor.html", "neuromorphic-software": "structured-markup/software.html", "neuromorphic-hardware": "structured-markup/hardware.html", "research-papers": "structured-markup/research-paper.html", "blog": "structured-markup/blog.html"}
    for et in ev_types:
        if isinstance(et, dict) and et.get("id") and et.get("has_leaf_events", True):
            jmap[str(et["id"])] = "structured-markup/event.html"
    excl_paths = {
        p_ex for ex_it in ((hcfg.get("search") or {}).get("excludes") or [])
        for rt in [str((ex_it.get("path") if isinstance(ex_it, dict) else "") or "").strip()]
        for part in (rt[1:-1] if rt.startswith("{") and rt.endswith("}") else rt).split(",")
        if (p_ex := part.strip().strip("/"))
    }

    def lookup_sc(path_str: str) -> str | None:
        cur = path_str.strip("/")
        while cur:
            if cur in sc_map:
                return sc_map[cur]
            cur = cur.rsplit("/", 1)[0] if "/" in cur else ""
        return None

    def layout_has_og(*lays: str | None) -> bool:
        seeds = {t if t.endswith(".html") else f"{t}.html" for l in lays if l and l in lay_txt for _, t in PARTIAL_CALL_RE.findall(lay_txt[l])}
        return "components/og-preview.html" in _reachable_partials(seeds, partial_graph)

    sw_subcats = sum(
        1 for ri in parsed_content
        if os.path.basename(ri) == "_index.md" and os.path.dirname(ri).removeprefix("content/").startswith("neuromorphic-computing/software/")
    )
    sections, standalone_pages = [], []
    for rel_idx, info in sorted(parsed_content.items()):
        bn, fm = os.path.basename(rel_idx), info.get("fm") or {}
        if rel_idx == "content/_index.md":
            standalone_pages.append({"file": rel_idx, "url": "/", "layout": "home.html", "aliases": fm.get("aliases") or []})
            continue
        if bn != "_index.md":
            parts = rel_idx.split("/")
            if len(parts) == 3 and bn == "index.md":
                slug = parts[1]
                slay = next((x for x in (f"{slug}/single.html", "single.html") if x in lay_txt), None)
                es: dict = {"file": rel_idx, "url": f"/{slug}/", "layout": slay, "search_category": lookup_sc(slug)}
                if isinstance(fm.get("sitemap"), dict) and fm["sitemap"].get("disable"):
                    es["sitemap_disabled"] = True
                if slug in excl_paths:
                    es["search_excluded"] = True
                standalone_pages.append(es)
            continue
        sdir = os.path.dirname(rel_idx).removeprefix("content/")
        if sdir.startswith("neuromorphic-computing/software/"):
            continue
        top = sdir.split("/")[0]
        etype = str(fm.get("type") or cas_sec.get(sdir) or cas_sec.get(top) or top)
        clay = str(fm.get("layout") or "").strip()
        if clay and clay not in ("list", "single"):
            cands = (f"{etype}/{clay}.html", f"{top}/{clay}.html", f"{clay}.html")
        else:
            cands = (f"{etype}/list.html", f"{top}/list.html", "list.html")
        list_lay = next((x for x in cands if x in lay_txt), None)
        single_lay = next((x for x in (f"{etype}/single.html", f"{top}/single.html", "single.html") if x in lay_txt), None)
        lt = lay_txt.get(list_lay or "", "")
        se = {
            "dir": f"content/{sdir}", "url": permalinks.get(f"{sdir} (section)") or f"/{sdir}/",
            "type": etype, "search_category": lookup_sc(sdir), "list_layout": list_lay, "single_layout": single_lay,
            "paginated": (".Paginate" in lt) or (".Paginator" in lt), "has_og": layout_has_og(list_lay, single_lay),
            "jsonld": jmap.get(etype) or jmap.get(top),
        }
        if sdir == "neuromorphic-computing/software" and sw_subcats:
            se["subcategories"] = sw_subcats
        sections.append(se)
    return {
        "disable_kinds": hcfg.get("disableKinds") or [], "home_outputs": ((hcfg.get("outputs") or {}).get("home") or []),
        "permalinks": permalinks, "redirects": redirs, "standalone_pages": standalone_pages, "sections": sections,
    }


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


def build_system_prompt(root_dir: str, preset: str | None, is_spec: bool, git_meta: dict, payload_keys: set[str]) -> str:
    stack_header, hugo_invariants = load_agents_blocks(root_dir)
    tmpl = META_DIRECTIVE if preset == "meta" else (SPEC_DIRECTIVE if is_spec else (DATA_DIRECTIVE if preset == "data" else CODE_DIRECTIVE))
    base = tmpl.format(stack_header=stack_header, hugo_invariants=hugo_invariants)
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
        ("partial_graph", "`partial_graph` (Hugo partial contracts, `cached` scope, `calls`/`called_by`, `shortcodes`, `render_hooks`, `unreferenced`)"),
        ("data_bindings", "`data_bindings` (`data/*` producers vs layout/CSS/config/script consumers)"),
        ("asset_graph", "`asset_graph` (pure CSS pipeline, JS ES module imports, page-scoped JS, `unused_css_classes`)"),
        ("store_flags", "`store_flags` (`.Store.Set`/`.Store.Get` feature-flag graph + `<head>` timing warnings)"),
        ("dom_bindings", "`dom_bindings` (JS `#id`/`[data-*]`/class selectors mapped to HTML layouts + unmatched warnings)"),
        ("content_census", "`content_census` (section counts, shortcodes, unused icons, `legacy_key_hits`, `unread_fm_keys`, optional keys, KG summary)"),
        ("entity_manifest", "`entity_manifest` (compact slug/title index across all entities + `unmatched_person_refs`)"),
        ("schema_drift_matrix", "`schema_drift_matrix` (archetypes + `archetype_drift`, issue templates, search fields, compiled/unreferenced keys)"),
        ("route_map", "`route_map` (standalone pages & dirs -> URLs, cascades, pagination, layouts, transitive `has_og`, JSON-LD, redirects)"),
        ("entity_graph", "`entity_graph` (full contributors/orgs/hardware/software graph + `coverage_gaps`)"),
        ("repo_manifest", "`repo_manifest` (synthetic `/tmp` dry-run index + binary dir stats)"),
        ("meta_telemetry", "`meta_telemetry` (`preset_matrix`, `largest_files_repo`, `sampling_coverage`, `rule_hit_counts`, `usage_summary`)"),
        ("diagnostics", "`diagnostics` (tool versions, validator/normalizer output, optional `audit_contributors`/`hugo_stats`/`build_metrics`)"),
        ("asset_map", "`asset_map` (plugin code files, `media_files` inventory, collapsed media counts, icon counts, optional `fa_icons`)"),
    ):
        if k in payload_keys:
            key_notes.append(desc)
    addendum = f"BUNDLE (schema v{SCHEMA_VERSION}): " + "; ".join(key_notes) + "."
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
    print(f"{bold('ONM Context Bundle')} {dim(f'(schema v{SCHEMA_VERSION})')}  {cyan(f'[{preset_tag} / {mode_lbl}]')}  {dim(git_ref)}")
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

    if est_tokens > 350_000:
        print(f"\n  {yellow('Note:')} Bundle is large (~{est_tokens:,} tokens). Consider {cyan('--preset ui')}, {cyan('--preset data')}, or {cyan('--since dirty')} to focus context.")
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
    description = f"""Generate a schema v{SCHEMA_VERSION} context bundle (.txt) for AI Studio and Antigravity.

PRESETS (pick one, or omit for 'site'):
  site   (default) Full layouts/CSS/JS/config/data/scripts + schema-coverage
                   content exemplars (best for cross-cutting refactors & audits).
  ui               Focused layouts/CSS/JS/config/data + partial/asset/store/DOM graphs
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
  python3 generate_context.py --spec --no-scripts      # site spec without scripts/ (~280 KB smaller)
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
    g_target.add_argument("--scripts", action=argparse.BooleanOptionalAction, default=None, help="Include scripts/ build/audit tooling (default: on for site/data/meta, off for ui).")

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
    include_manifest = effective_preset in ("site", "data")
    content_census, entity_graph, entity_manifest, reg_icons = build_census_and_graph(SCRIPT_DIR, parsed_content, effective_preset == "data", include_manifest)
    include_graphs = effective_preset in ("site", "ui", "meta")
    partial_graph = build_partial_graph(SCRIPT_DIR) if (include_graphs or effective_preset == "data") else None
    data_bindings = build_data_bindings(SCRIPT_DIR) if effective_preset in ("site", "ui", "data", "meta") else None
    asset_graph = build_asset_graph(SCRIPT_DIR, parsed_content) if include_graphs else None
    store_flags = build_store_flags(SCRIPT_DIR, partial_graph) if include_graphs else None
    dom_bindings = build_dom_bindings(SCRIPT_DIR, asset_graph, partial_graph) if include_graphs else None
    schema_drift_matrix = build_schema_drift_matrix(SCRIPT_DIR, content_census) if effective_preset in ("site", "data", "meta") else None
    route_map = build_route_map(SCRIPT_DIR, parsed_content, partial_graph) if effective_preset in ("site", "ui", "data") else None
    if not include_graphs:
        partial_graph = None
    changed_files = get_changed_files_since(args.since, SCRIPT_DIR) if since_active else None
    include_scripts = (effective_preset != "ui") if args.scripts is None else bool(args.scripts)
    collapse_unbundled = bool(args.paths) and not effective_preset and not args.full_data
    selected, elided, _, total_leaves = compute_selection(
        inventory, parsed_content, effective_preset, args.paths, changed_files, sample_limit,
        include_scripts=include_scripts,
    )
    bundled_files, by_top_dir, unbundled_paths, asset_map = assemble_files(
        inventory, parsed_content, selected, content_mode, args.full_data, since_active,
        elided, total_leaves, reg_icons, SCRIPT_DIR, args.icon_catalog,
        collapse_unbundled=collapse_unbundled,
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
        "schema_version": SCHEMA_VERSION,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generator": "generate_context.py",
        "git": git_meta,
        "options": {
            "preset": effective_preset, "is_spec": is_spec, "paths": args.paths,
            "since": args.since, "sample_limit": sample_limit, "full_content": args.full_content,
            "full_data": args.full_data, "scripts": include_scripts, "diagnostics": args.diagnostics,
            "build_metrics": args.build_metrics, "icon_catalog": args.icon_catalog, "format": args.format,
        },
        "stats": {"bundled_files": len(bundled_files), "by_top_dir": by_top_dir, "elided_content": elided},
    }
    if diagnostics is not None:
        payload["diagnostics"] = diagnostics
    if partial_graph is not None:
        payload["partial_graph"] = partial_graph
    if data_bindings is not None:
        payload["data_bindings"] = data_bindings
    if asset_graph is not None:
        payload["asset_graph"] = asset_graph
    if store_flags is not None:
        payload["store_flags"] = store_flags
    if dom_bindings is not None:
        payload["dom_bindings"] = dom_bindings
    payload["content_census"] = content_census
    if entity_manifest is not None:
        payload["entity_manifest"] = entity_manifest
    if schema_drift_matrix is not None:
        payload["schema_drift_matrix"] = schema_drift_matrix
    if route_map is not None:
        payload["route_map"] = route_map
    if entity_graph is not None:
        payload["entity_graph"] = entity_graph
    if repo_manifest is not None:
        payload["repo_manifest"] = repo_manifest
    if meta_telemetry is not None:
        payload["meta_telemetry"] = meta_telemetry
    payload["asset_map"] = asset_map
    payload["unbundled_paths"] = unbundled_paths
    payload["files"] = bundled_files
    payload["system_prompt"] = build_system_prompt(SCRIPT_DIR, effective_preset, is_spec, git_meta, set(payload.keys())) if args.prompt else ""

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
