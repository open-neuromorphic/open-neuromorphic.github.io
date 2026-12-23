#!/usr/bin/env python3
from __future__ import annotations

import argparse
from collections import defaultdict
from datetime import datetime, timezone
import fnmatch
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_MD_OUTPUT = "onm_website_hugo_code_bundle.md"
DEFAULT_JSON_OUTPUT = "onm_website_hugo_code_bundle.txt"
DEFAULT_SPEC_MD_OUTPUT = "onm_website_hugo_spec_bundle.md"
DEFAULT_SPEC_JSON_OUTPUT = "onm_website_hugo_spec_bundle.txt"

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
    DEFAULT_MD_OUTPUT, DEFAULT_JSON_OUTPUT, DEFAULT_SPEC_MD_OUTPUT, DEFAULT_SPEC_JSON_OUTPUT,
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

CORE_FILES = {
    "ARCHITECTURE.md", "hugo.toml", "go.mod", "package.json",
    "postcss.config.js", "tailwind.config.js", ".puppeteerrc.cjs",
}

CORE_PREFIXES = (
    "layouts/", "archetypes/", "assets/scss/", "assets/js/", "assets/og-template/",
    "config/_default/", "data/", "i18n/", "scripts/", ".github/",
)

LAYOUT_CORE_FILES = {
    "ARCHITECTURE.md", "hugo.toml",
    "package.json", "postcss.config.js", "tailwind.config.js",
}

LAYOUT_CORE_PREFIXES = (
    "layouts/", "archetypes/", "assets/js/", "config/_default/",
    "data/", "i18n/", "scripts/", ".github/ISSUE_TEMPLATE/", ".github/workflows/",
)

DESIGN_CORE_FILES = {
    "ARCHITECTURE.md", "hugo.toml",
    "postcss.config.js", "tailwind.config.js", "data/theme.json", "data/used_icons.yml",
}

DESIGN_CORE_PREFIXES = ("layouts/", "assets/scss/", "assets/js/", "assets/og-template/")

CONFIG_CORE_FILES = {
    "hugo.toml", "go.mod", "package.json", "tailwind.config.js",
    "postcss.config.js", ".puppeteerrc.cjs",
}

BULK_CONTENT_FILES = {"ARCHITECTURE.md", "hugo.toml"}

BULK_CONTENT_PREFIXES = (
    "content/", "archetypes/", "config/_default/", "data/",
    "scripts/", "layouts/_partials/logic/",
)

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

COLLAPSE_MAP_DIRS = tuple(SAMPLING_DIRS)

MAX_FULL_TOML_BYTES = 16384
OVERSIZED_TOML_SAMPLE_ENTRIES = 3

SAMPLED_CACHE_JSON_FILES = {
    "data/fetched_issues.json": 2,
    "data/github_stars.json": 5,
}

PRESETS = {
    "core": {
        "scopes": ["core"],
        "content_mode": "compact",
        "sample_limit": 0,
        "parsed_fm": False,
        "icon_catalog": True,
    },
    "feature": {
        "scopes": ["core", "content"],
        "content_mode": "compact",
        "sample_limit": 2,
        "parsed_fm": False,
        "icon_catalog": True,
    },
    "redesign": {
        "scopes": ["core", "content"],
        "content_mode": "compact",
        "sample_limit": 0,
        "parsed_fm": False,
        "icon_catalog": True,
    },
    "bulk-content": {
        "scopes": ["bulk-content"],
        "content_mode": "compact",
        "sample_limit": 0,
        "parsed_fm": True,
        "icon_catalog": False,
    },
}

OG_GENERATED_RE = re.compile(r"(?:^og-image|-og)-(16x9|4x3|1x1|portrait)\.jpe?g$", re.IGNORECASE)
GOOGLE_VERIFY_RE = re.compile(r"^static/google[0-9a-f]+\.html$", re.IGNORECASE)
BUNDLE_FILE_RE = re.compile(r"^onm_website_hugo_(?:code|spec)_bundle.*\.(?:md|json|txt)$", re.IGNORECASE)
SHORTCODE_RE = re.compile(r"\{\{<[\s\S]*?>\}\}|\{\{%[\s\S]*?%\}\}")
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

AI_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT

STACK: Hugo (Extended v0.163+, v0.146+ layout structure: layouts/_partials, layouts/_shortcodes, layouts/_markup, root layouts/) + TailwindCSS + layered SCSS (`assets/scss/`). Templates: Go HTML. Content: Markdown+YAML frontmatter (contributor slugs + ISO 8601 start_datetime/end_datetime). Data: TOML/JSON. Automation: Node.js + Python 3.

RULES:
1. No decorative comment blocks (e.g., `// ---` or `{{/* ---`). CI enforces this. Keep code dense.
2. Deliver edits as one copy-pasteable bash command chained with `&&` (no bare `set -e`, no prose edits, no hand-written diffs).
3. Delivery format:
   - Targeted edits: emit one compact `python3 - <<'__PATCH_EOF__'` block (<3.5 KB, 1-4 line anchors, <100-col lines) asserting `count == 1` per anchor before writing.
   - New files, small files (<80 lines), or heavy rewrites (>50% changed): write complete files via `cat <<'__HUGO_FILE_EOF__' > path` (with `mkdir -p` as needed) chained with `&&`.
   - Bulk content/front-matter migrations: provide a Python 3 stdlib script (dry-run by default, `--apply` to write).
   - Never overwrite an excerpted (`compact`/`frontmatter`/`sampled`) file wholesale without requesting the full file first.
4. Hugo conventions:
   - Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
   - Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` — never `relLangURL`.
   - Keep business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) with strict `dict`/`Page` input contracts (`INPUT CONTRACT` header on every `layouts/_partials/` file).
   - Register all Font Awesome SVG icons in `data/used_icons.yml` and place component CSS in `@layer components` inside `assets/scss/`.
5. Always include verification commands (`python3 scripts/normalize_content.py`, `node scripts/validateContent.js --strict`, `hugo --gc --minify --cleanDestinationDir --printPathWarnings`, `HUGO_ENVIRONMENT=production hugo --gc --minify --cleanDestinationDir --printPathWarnings`) and end every response with a commit message stating WHY and GOAL.
"""

JSON_EXEC_ADDENDUM = """
JSON BUNDLE (schema v3): `files[path]` holds `{content, mode, sha256, lines, bytes}` plus optional `note`, `siblings` (bundle media/PDF/JSON assets), `og_variants`, `internal_links` (extracted from compacted/omitted bodies), and `fm` (pre-parsed frontmatter dict). `unbundled_paths`, `asset_map` (including `fa_version` and optional `fa_icons`), `git.recent_commits`, and `diagnostics` provide repo state. When Python code execution is enabled, query the attached JSON bundle programmatically and dry-run every patch anchor (`assert content.count(old) == 1`) or bulk migration filter against `files[path]["content"]` before emitting bash commands.
"""

SPEC_DIRECTIVE = """# SYSTEM PROMPT & CONTEXT (AGENT HANDOFF / SPEC MODE)

STACK: Hugo (Extended v0.163+, v0.146+ layout structure: layouts/_partials, layouts/_shortcodes, layouts/_markup, root layouts/) + TailwindCSS + layered SCSS (`assets/scss/`). Templates: Go HTML. Content: Markdown+YAML frontmatter (contributor slugs + ISO 8601 start_datetime/end_datetime). Data: TOML/JSON. Automation: Node.js + Python 3.

RULES (AGENT HANDOFF / ARCHITECTURAL SPEC MODE):
1. Purpose: This bundle is used for full-repo architectural design, high-coupling layout/data refactoring, or exhaustive auditing before handing off implementation to a coding agent (Antigravity) with direct filesystem, Hugo build, and Chrome DevTools access.
2. Do NOT output giant bash heredoc scripts, full-file dumps, or commit messages unless explicitly requested. Instead provide:
   - Exact layout/partial/data contracts and affected file paths.
   - Hugo/SCSS/JS edge cases (including dark/light mode, `partialCached` keys, `data/used_icons.yml`, and frontmatter schema constraints).
   - Verification checklist (`python3 scripts/normalize_content.py`, `node scripts/validateContent.js --strict`, `hugo --gc --minify --cleanDestinationDir --printPathWarnings`, `HUGO_ENVIRONMENT=production hugo --gc --minify --cleanDestinationDir --printPathWarnings`, dark/light visual checks).
3. Hugo invariants to uphold:
   - Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
   - Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` (never `relLangURL`).
   - Keep business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) with strict `dict`/`Page` input contracts (`INPUT CONTRACT` header on every `layouts/_partials/` file).
   - Register Font Awesome SVG icons in `data/used_icons.yml` and place component CSS in `@layer components` inside `assets/scss/`.
   - No decorative comment blocks (`// ---` or `{{/* ---`).
"""


def has_path_prefix(rel_path: str, prefix: str) -> bool:
    clean = prefix.rstrip("/")
    return rel_path == clean or rel_path.startswith(clean + "/")


def is_sensitive_file(filename: str) -> bool:
    lower = filename.lower()
    if lower == ".env" or lower.startswith(".env."):
        return True
    return os.path.splitext(lower)[1] in SENSITIVE_EXTENSIONS


def is_generated_bundle_file(filename: str) -> bool:
    return bool(BUNDLE_FILE_RE.match(filename))


def get_language(ext: str) -> str:
    mapping = {
        "py": "python", "js": "javascript", "mjs": "javascript",
        "cjs": "javascript", "ts": "typescript", "md": "markdown",
        "yml": "yaml", "sh": "bash",
    }
    cleaned = ext.lower().strip(".")
    return mapping.get(cleaned, cleaned)


def make_fence(content: str, min_len: int = 4) -> str:
    max_run = max((len(m.group(0)) for m in re.finditer(r"`+", content)), default=0)
    return "`" * max(min_len, max_run + 1)


def pluralize(n: int, singular: str, plural: str | None = None) -> str:
    return f"{n} {singular if n == 1 else (plural or singular + 's')}"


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
        pkg = "wl-clipboard" if wl else "xclip"
        return False, f"install clipboard tool: sudo apt install {pkg}"
    err = "unknown error"
    for cmd, lbl in cmds:
        try:
            r = subprocess.run(
                cmd, input=uri, stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL, timeout=10, check=False,
            )
            if r.returncode == 0:
                return True, lbl
            err = f"{lbl} exited with code {r.returncode}"
        except Exception as exc:
            err = f"{lbl} failed ({exc})"
    return False, err


def run_cmd(cmd: list[str], cwd: str, timeout: int = 15, stdin_text: str | None = None) -> subprocess.CompletedProcess | None:
    try:
        return subprocess.run(
            cmd, input=stdin_text, capture_output=True, text=True,
            cwd=cwd, timeout=timeout, check=False,
        )
    except Exception:
        return None


def run_git(args: list[str], cwd: str) -> subprocess.CompletedProcess | None:
    return run_cmd(["git", *args], cwd, timeout=10)


def get_git_metadata(cwd: str, extra_excludes: set[str] | None = None) -> dict:
    info: dict = {"branch": None, "commit": None, "dirty_files": []}
    excl = extra_excludes or set()
    res_branch = run_git(["rev-parse", "--abbrev-ref", "HEAD"], cwd)
    if res_branch and res_branch.returncode == 0:
        info["branch"] = res_branch.stdout.strip()
    res_sha = run_git(["rev-parse", "--short", "HEAD"], cwd)
    if res_sha and res_sha.returncode == 0:
        info["commit"] = res_sha.stdout.strip()
    res_status = run_git(["status", "--porcelain"], cwd)
    if res_status and res_status.returncode == 0:
        dirty = []
        for line in res_status.stdout.splitlines():
            if len(line) > 3:
                rel = line[3:].strip().split(" -> ")[-1].strip('"').replace("\\", "/")
                fname = os.path.basename(rel)
                if fname not in EXCLUDE_FILES and not is_sensitive_file(fname) and not is_generated_bundle_file(fname) and rel not in excl:
                    dirty.append(rel)
        info["dirty_files"] = sorted(set(dirty))
    return info


def get_changed_files_since(git_ref: str, cwd: str) -> set[str]:
    changed: set[str] = set()
    ref_lower = git_ref.lower()
    target_ref = "HEAD" if ref_lower in ("dirty", "uncommitted", "wip") else ("@{yesterday}" if ref_lower == "yesterday" else git_ref)
    res_diff = run_git(["diff", "--name-only", target_ref], cwd)
    if res_diff and res_diff.returncode == 0:
        changed.update(ln.strip().replace("\\", "/") for ln in res_diff.stdout.splitlines() if ln.strip())
    elif res_diff is not None:
        print(f"Warning: git diff failed for '--since {git_ref}': {res_diff.stderr.strip()}")
    res_untracked = run_git(["ls-files", "--others", "--exclude-standard"], cwd)
    if res_untracked and res_untracked.returncode == 0:
        changed.update(ln.strip().replace("\\", "/") for ln in res_untracked.stdout.splitlines() if ln.strip())
    return changed


def get_recent_commits(cwd: str, limit: int = 10) -> list[dict]:
    fmt = "--pretty=format:===COMMIT===%n%cd%x1f%h%x1f%s"
    res = run_git(["log", "-n", str(limit), "--name-status", fmt, "--date=format:%Y-%m-%d %H:%M"], cwd)
    if not res or res.returncode != 0 or not res.stdout.strip():
        return []
    commits = []
    for block in res.stdout.strip().split("===COMMIT==="):
        lines = block.strip().splitlines()
        if not lines:
            continue
        header = lines[0].split("\x1f", 2)
        if len(header) != 3:
            continue
        files_modified = [ln.strip() for ln in lines[1:] if re.match(r"^[A-Z][0-9]*\s+(.+)", ln.strip())]
        commits.append({"date": header[0], "sha": header[1], "subject": header[2], "files": files_modified})
    return commits


def collect_diagnostics(root_dir: str) -> dict:
    tools: dict[str, str] = {}
    for key, cmd in (("hugo", ["hugo", "version"]), ("node", ["node", "-v"]), ("python", [sys.executable, "--version"])):
        res = run_cmd(cmd, root_dir, timeout=5)
        if res and res.returncode == 0:
            first_line = (res.stdout or res.stderr).strip().splitlines()[0] if (res.stdout or res.stderr).strip() else ""
            if first_line:
                tools[key] = first_line
    diag: dict = {"tools": tools}

    val_script = os.path.join(root_dir, "scripts", "validateContent.js")
    if os.path.isfile(val_script) and shutil.which("node"):
        res = run_cmd(["node", "scripts/validateContent.js"], root_dir, timeout=20)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["validate_content"] = {"exit_code": res.returncode, "output": lines[:80]}

    norm_script = os.path.join(root_dir, "scripts", "normalize_content.py")
    if os.path.isfile(norm_script):
        res = run_cmd([sys.executable, "scripts/normalize_content.py"], root_dir, timeout=15)
        if res is not None:
            lines = [ln.rstrip() for ln in (res.stdout + "\n" + res.stderr).splitlines() if ln.strip()]
            diag["normalize_content"] = {"exit_code": res.returncode, "output": lines[:40]}

    return diag


def get_fa_metadata(root_dir: str, include_catalog: bool) -> dict:
    meta: dict = {}
    css_path = os.path.join(root_dir, "static", "plugins", "font-awesome", "css", "all.min.css")
    if os.path.isfile(css_path):
        try:
            with open(css_path, "r", encoding="utf-8", errors="replace") as f:
                head = f.read(512)
            m = re.search(r"Font Awesome Free\s+[0-9][0-9A-Za-z._-]*", head)
            if m:
                meta["fa_version"] = m.group(0)
        except Exception:
            pass
    if include_catalog:
        svgs_root = os.path.join(root_dir, "static", "plugins", "font-awesome", "svgs")
        if os.path.isdir(svgs_root):
            catalog: dict[str, list[str]] = {}
            for style in ("solid", "regular", "brands"):
                sdir = os.path.join(svgs_root, style)
                if os.path.isdir(sdir):
                    catalog[style] = sorted(
                        os.path.splitext(fn)[0]
                        for fn in os.listdir(sdir)
                        if fn.lower().endswith(".svg")
                    )
            if catalog:
                meta["fa_icons"] = catalog
    return meta


def batch_parse_frontmatter(root_dir: str, rel_paths: list[str]) -> dict[str, dict]:
    if not rel_paths:
        return {}
    utils_js = os.path.join(root_dir, "scripts", "lib", "utils.js")
    if os.path.isfile(utils_js) and shutil.which("node"):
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
        res = run_cmd(["node", "-e", node_code], root_dir, timeout=20, stdin_text=json.dumps(rel_paths))
        if res and res.returncode == 0 and res.stdout.strip():
            try:
                parsed = json.loads(res.stdout)
                if isinstance(parsed, dict):
                    return parsed
            except Exception:
                pass

    out: dict[str, dict] = {}
    yaml_mod = None
    tomllib_mod = None
    try:
        import yaml as yaml_mod
    except ImportError:
        pass
    try:
        import tomllib as tomllib_mod
    except ImportError:
        pass

    if not yaml_mod and not tomllib_mod:
        print("Note: Skipping parsed frontmatter (neither Node scripts/lib/utils.js nor PyYAML available).")
        return out

    for rel in rel_paths:
        full_path = os.path.join(root_dir, rel)
        try:
            with open(full_path, "r", encoding="utf-8", errors="replace") as f:
                fm_block, _ = split_frontmatter(f.read())
            if not fm_block:
                continue
            lines = fm_block.splitlines()
            if len(lines) < 3:
                continue
            delim = lines[0].strip()
            inner = "\n".join(lines[1:-1])
            parsed_obj = None
            if delim == "---" and yaml_mod:
                parsed_obj = yaml_mod.safe_load(inner)
            elif delim == "+++" and tomllib_mod:
                parsed_obj = tomllib_mod.loads(inner)
            if isinstance(parsed_obj, dict) and parsed_obj:
                out[rel] = json.loads(json.dumps(parsed_obj, default=str))
        except Exception as exc:
            out[rel] = {"_parse_error": str(exc)}
    return out


def render_git_history_markdown(commits: list[dict]) -> str:
    lines = [
        "## RECENT ACTIVITY LOG (Git History)",
        "> *The following are the most recent commits. Understanding the WHY and GOAL of these changes helps prevent regressions.*",
        "",
    ]
    if not commits:
        lines.append("*No git history found.*")
        return "\n".join(lines)
    for c in commits:
        lines.append(f"**{c['date']} | [{c['sha']}] {c['subject']}**")
        if c["files"]:
            lines.append("\n**Files Updated:**")
            lines.extend(f"  - `{entry}`" for entry in c["files"])
        lines.append("")
    return "\n".join(lines)


def render_diagnostics_markdown(diag: dict) -> str:
    lines = ["## DIAGNOSTICS SNAPSHOT", ""]
    tools = diag.get("tools") or {}
    if tools:
        lines.append("**Tools:** " + " | ".join(f"`{k}`: `{v}`" for k, v in tools.items()))
        lines.append("")
    for key, label in (("validate_content", "validateContent.js"), ("normalize_content", "normalize_content.py")):
        entry = diag.get(key)
        if entry:
            body = "\n".join(entry.get("output") or [])
            fence = make_fence(body)
            lines.extend([f"**{label}** (exit {entry.get('exit_code')}):", f"{fence}text", body, fence, ""])
    return "\n".join(lines)


def _match_scope(rel_path: str, scope: str) -> bool:
    if scope == "all":
        return True
    root_dir = rel_path.split("/", 1)[0]
    if scope == "core":
        return rel_path in CORE_FILES or rel_path.startswith(CORE_PREFIXES)
    if scope == "bulk-content":
        return rel_path in BULK_CONTENT_FILES or rel_path.startswith(BULK_CONTENT_PREFIXES)
    if scope == "layouts":
        return rel_path in LAYOUT_CORE_FILES or rel_path.startswith(LAYOUT_CORE_PREFIXES)
    if scope == "design":
        return rel_path in DESIGN_CORE_FILES or rel_path.startswith(DESIGN_CORE_PREFIXES)
    if scope == "content":
        return root_dir == "content"
    if scope == "assets":
        return root_dir in ("assets", "static")
    if scope == "config":
        return root_dir in ("config", "data", "i18n", "scripts", ".github") or rel_path in CONFIG_CORE_FILES
    return True


def is_in_scope(rel_path: str, scopes: list[str]) -> bool:
    return any(_match_scope(rel_path, scope) for scope in scopes)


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
    in_indented = False
    prev_blank = True
    omitted_code_blocks = omitted_lines = omitted_words = 0

    for ln in body.splitlines():
        m_fence = re.match(r"^[ ]{0,3}(`{3,}|~{3,})(.*)$", ln)
        is_blank = not ln.strip()
        is_indented = ln.startswith("    ") or ln.startswith("\t")

        if in_fence:
            omitted_lines += 1
            omitted_words += len(ln.split())
            if m_fence and m_fence.group(1)[0] == fence_char and len(m_fence.group(1)) >= fence_len and not m_fence.group(2).strip():
                in_fence = False
                prev_blank = True
            continue

        if in_indented:
            if is_blank:
                omitted_lines += 1
                continue
            if is_indented:
                omitted_lines += 1
                omitted_words += len(ln.split())
                continue
            in_indented = False
            prev_blank = True

        if m_fence:
            if cur_seg:
                segments.append("\n".join(cur_seg))
                cur_seg = []
            in_fence, fence_char, fence_len = True, m_fence.group(1)[0], len(m_fence.group(1))
            omitted_code_blocks += 1
            omitted_lines += 1
            omitted_words += len(ln.split())
            prev_blank = False
        elif prev_blank and is_indented and not is_blank:
            if cur_seg:
                segments.append("\n".join(cur_seg))
                cur_seg = []
            in_indented = True
            omitted_code_blocks += 1
            omitted_lines += 1
            omitted_words += len(ln.split())
            prev_blank = False
        else:
            cur_seg.append(ln)
            prev_blank = is_blank

    if cur_seg:
        segments.append("\n".join(cur_seg))
    return segments, omitted_code_blocks, omitted_lines, omitted_words


def extract_internal_links(body: str) -> list[str]:
    if not body.strip():
        return []
    segments, _, _, _ = strip_code_blocks(body)
    found: set[str] = set()
    for seg in segments:
        candidates = (
            MD_LINK_RE.findall(seg)
            + HUGO_REF_RE.findall(seg)
            + HTML_HREF_RE.findall(seg)
        )
        for raw in candidates:
            target = raw.strip().strip("<>")
            if not target:
                continue
            lower = target.lower()
            if lower.startswith(("http://", "https://", "mailto:", "tel:", "javascript:", "data:", "#")):
                continue
            found.add(target)
    return sorted(found)


def extract_frontmatter_only(content: str) -> tuple[str, str | None]:
    fm, body = split_frontmatter(content)
    if not fm or not body.strip():
        return content, None
    note = f"frontmatter-only: body omitted ({pluralize(len(body.splitlines()), 'line')}, ~{len(body.split())} words)"
    return fm, note


def compact_markdown_content(content: str, min_body_chars: int = 600, min_body_lines: int = 12) -> tuple[str, str | None]:
    fm, body = split_frontmatter(content)
    if not body.strip():
        return content, None
    body_lines = body.splitlines()
    if len(body) <= min_body_chars and sum(1 for ln in body_lines if ln.strip()) <= min_body_lines:
        return content, None

    segments, omitted_code_blocks, omitted_lines, omitted_words = strip_code_blocks(body)

    kept_blocks: list[str] = []
    for seg in segments:
        sc_events: list[tuple[int, int, str]] = []
        occupied: list[tuple[int, int]] = []

        def overlaps(a: int, b: int) -> bool:
            return any(not (b <= s or a >= e) for s, e in occupied)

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
                if nested:
                    snippet = f"{open_tag}\n  <!-- ... prose omitted ... -->\n  " + "\n  ".join(nested) + f"\n{close_tag}"
                else:
                    snippet = f"{open_tag} <!-- ... ~{len(inner_clean.split())} words omitted ... --> {close_tag}"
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

    if omitted_lines == 0 and omitted_code_blocks == 0:
        return content, None

    note_parts = [pluralize(omitted_lines, "line"), f"~{omitted_words} words"]
    if omitted_code_blocks:
        note_parts.append(pluralize(omitted_code_blocks, "code block"))
    note = f"compact-content: {', '.join(note_parts)} omitted; frontmatter, headings, shortcodes & image embeds retained"
    out_parts = ([fm] if fm else []) + (["\n".join(kept_blocks)] if kept_blocks else [])
    return "\n\n".join(out_parts), note


def clean_toml_content(content: str) -> str:
    return "\n".join(ln for ln in content.splitlines() if not re.match(r"^\s*#{10,}", ln))


def sample_toml_by_table(content: str, max_per_table: int) -> tuple[str, bool]:
    out: list[str] = []
    counts: dict[str, int] = {}
    elided_tables: set[str] = set()
    skipping = False
    skipped_parent: str | None = None
    was_sampled = False

    for line in content.splitlines():
        m_arr = re.match(r"^\s*\[\[([^\]]+)\]\]", line)
        m_tbl = re.match(r"^\s*\[([^\[\]]+)\]", line) if not m_arr else None
        if m_arr:
            table_name = m_arr.group(1).strip()
            if skipped_parent and (table_name == skipped_parent or table_name.startswith(skipped_parent + ".")):
                skipping = True
                continue
            skipped_parent = None
            for k in [k for k in counts if k.startswith(table_name + ".")]:
                del counts[k]
                elided_tables.discard(k)
            counts[table_name] = counts.get(table_name, 0) + 1
            if counts[table_name] > max_per_table:
                was_sampled = True
                if table_name not in elided_tables:
                    out.append(f"# ... (additional [[{table_name}]] entries elided)")
                    elided_tables.add(table_name)
                skipping, skipped_parent = True, table_name
                continue
            skipping = False
        elif m_tbl:
            table_name = m_tbl.group(1).strip()
            if skipped_parent and table_name.startswith(skipped_parent + "."):
                skipping = True
                continue
            skipped_parent, skipping = None, False
        elif skipping:
            continue
        out.append(line)
    return "\n".join(out), was_sampled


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


def select_sampled_paths(candidates: list[str], s_dir: str, limit: int) -> tuple[set[str], int]:
    if limit <= 0 or len(candidates) <= limit:
        return set(candidates), 0
    prefix = s_dir + "/"
    groups: dict[str, list[str]] = defaultdict(list)
    for rel_path in sorted(candidates):
        parts = rel_path[len(prefix):].split("/")
        groups[parts[0] if len(parts) >= 3 else ""].append(rel_path)

    selected: list[str] = []
    if len(groups) > 1:
        keys, idx = sorted(groups), 0
        while len(selected) < limit:
            added = False
            for gk in keys:
                if idx < len(groups[gk]):
                    selected.append(groups[gk][idx])
                    added = True
                    if len(selected) >= limit:
                        break
            if not added:
                break
            idx += 1
    else:
        selected = sorted(candidates)[:limit]
    return set(selected), len(candidates) - len(selected)


def find_enclosing_bundle(rel_path: str, leaf_bundle_dirs: set[str], branch_bundle_dirs: set[str]) -> str | None:
    parent = os.path.dirname(rel_path)
    if parent in leaf_bundle_dirs:
        return f"{parent}/index.md"
    if parent in branch_bundle_dirs:
        return f"{parent}/_index.md"
    cur = parent
    while cur and cur != "content":
        if cur in leaf_bundle_dirs:
            return f"{cur}/index.md"
        next_cur = os.path.dirname(cur)
        if next_cur == cur:
            break
        cur = next_cur
    return None


def gather_project_data(
    root_dir: str,
    scopes: list[str],
    explicit_paths: list[str],
    since: str | None = None,
    content_mode: str = "compact",
    content_sample_limit: int = 0,
    sample_caches: bool = True,
    with_parsed_fm: bool = False,
    with_icon_catalog: bool = False,
    full_map: bool = False,
    extra_exclude_rel_paths: set[str] | None = None,
) -> dict:
    changed_files = get_changed_files_since(since, root_dir) if since else None
    excluded_rel = set(extra_exclude_rel_paths or ())

    map_paths: list[str] = []
    collapsed_content_paths: dict[str, list[str]] = defaultdict(list)
    plugin_code_files: list[str] = []
    plugin_collapsed_counts: dict[str, int] = defaultdict(int)
    media_top_files: dict[str, list[str]] = defaultdict(list)
    media_collapsed_counts: dict[str, int] = defaultdict(int)
    media_og_counts: dict[str, int] = defaultdict(int)
    candidates: list[tuple[str, str, str, bool]] = []

    leaf_bundle_dirs: set[str] = set()
    branch_bundle_dirs: set[str] = set()
    content_non_md_files: list[str] = []

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDE_DIRS)
        rel_dir = os.path.relpath(root, root_dir).replace("\\", "/")
        if rel_dir == "content" or rel_dir.startswith("content/"):
            if "index.md" in files:
                leaf_bundle_dirs.add(rel_dir)
            elif "_index.md" in files:
                branch_bundle_dirs.add(rel_dir)

        for f in sorted(files):
            if f in EXCLUDE_FILES or is_sensitive_file(f) or is_generated_bundle_file(f):
                continue
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, root_dir).replace("\\", "/")
            if rel_path in excluded_rel:
                continue
            ext = os.path.splitext(f)[1].lower().strip()
            explicit_hit = bool(explicit_paths) and matches_explicit_paths(rel_path, explicit_paths)

            plugin_root = next((p for p in PLUGIN_MAP_PATHS if has_path_prefix(rel_path, p)), None)
            if plugin_root is not None:
                if ext in PLUGIN_CODE_EXTENSIONS:
                    plugin_code_files.append(rel_path)
                    map_paths.append(rel_path)
                else:
                    parts = rel_path[len(plugin_root) + 1:].split("/")
                    bucket = f"{plugin_root}/{parts[0]}" if len(parts) > 1 else plugin_root
                    plugin_collapsed_counts[bucket] += 1
                if explicit_hit and ext in PLUGIN_CODE_EXTENSIONS and (changed_files is None or rel_path in changed_files):
                    candidates.append((rel_path, full_path, ext, explicit_hit))
                continue

            media_root = next((p for p in MEDIA_MAP_PATHS if has_path_prefix(rel_path, p)), None)
            if media_root is not None:
                parts = rel_path[len(media_root) + 1:].split("/")
                if OG_GENERATED_RE.search(f):
                    media_og_counts[media_root] += 1
                elif len(parts) > 1:
                    media_collapsed_counts[f"{media_root}/{parts[0]}"] += 1
                else:
                    media_top_files[media_root].append(rel_path)
                continue

            if rel_path.startswith("content/") and ext != ".md":
                content_non_md_files.append(rel_path)
                if not explicit_hit:
                    continue

            if ext in EXCLUDE_EXTENSIONS:
                continue
            if not explicit_hit and rel_path.startswith("content/blog/") and (ext in {".json", ".csv", ".ipynb", ".py", ".sh", ".txt"} or f == "Dockerfile"):
                continue

            collapsed_target = next((cdir for cdir in COLLAPSE_MAP_DIRS if f != "_index.md" and rel_path.startswith(cdir + "/")), None)
            if collapsed_target:
                collapsed_content_paths[collapsed_target].append(rel_path)
                if full_map:
                    map_paths.append(rel_path)
            else:
                map_paths.append(rel_path)

            if changed_files is not None and rel_path not in changed_files:
                continue
            if not explicit_hit:
                if not scopes or not is_in_scope(rel_path, scopes):
                    continue
                if rel_path in EXCLUDE_BUNDLE_PATHS or GOOGLE_VERIFY_RE.match(rel_path):
                    continue
            if not explicit_hit:
                if ext in SCRIPTING_EXTENSIONS and not rel_path.startswith("scripts/"):
                    continue
                if ext not in LAYOUT_EXTENSIONS and ext not in SCRIPTING_EXTENSIONS:
                    continue
            candidates.append((rel_path, full_path, ext, explicit_hit))

    bundle_siblings: dict[str, list[str]] = defaultdict(list)
    bundle_og_variants: dict[str, list[str]] = defaultdict(list)
    for rel_asset in content_non_md_files:
        owner = find_enclosing_bundle(rel_asset, leaf_bundle_dirs, branch_bundle_dirs)
        if not owner:
            continue
        owner_dir = os.path.dirname(owner)
        rel_to_bundle = os.path.relpath(rel_asset, owner_dir).replace("\\", "/")
        fname = os.path.basename(rel_asset)
        m_og = OG_GENERATED_RE.search(fname)
        if m_og:
            bundle_og_variants[owner].append(m_og.group(1).lower())
        else:
            bundle_siblings[owner].append(rel_to_bundle)

    for media_root, paths in sorted(media_top_files.items()):
        if len(paths) <= MEDIA_LIST_LIMIT:
            map_paths.extend(paths)
        else:
            media_collapsed_counts[media_root] += len(paths)

    collapsed_assets: dict[str, str] = {}
    for bucket, count in sorted(plugin_collapsed_counts.items()):
        map_paths.append(f"{bucket}/... ({count} non-code files collapsed)")
        collapsed_assets[bucket] = f"{count} non-code files"
    for bucket, count in sorted(media_collapsed_counts.items()):
        map_paths.append(f"{bucket}/... ({count} asset files collapsed)")
        collapsed_assets[bucket] = f"{count} asset files"
    for media_root, count in sorted(media_og_counts.items()):
        map_paths.append(f"{media_root}/... ({count} generated OG images collapsed)")
        collapsed_assets[f"{media_root} (generated OG)"] = f"{count} generated OG images"

    if not full_map:
        for cdir in sorted(collapsed_content_paths):
            map_paths.append(f"{cdir}/... ({len(collapsed_content_paths[cdir])} leaf files collapsed)")
    map_paths.sort()
    for cdir in collapsed_content_paths:
        collapsed_content_paths[cdir].sort()

    sampling_groups: dict[str, list[str]] = defaultdict(list)
    for rel_path, _, ext, explicit_hit in candidates:
        if explicit_hit or content_sample_limit <= 0 or ext != ".md" or os.path.basename(rel_path) == "_index.md":
            continue
        for s_dir in SAMPLING_DIRS:
            if rel_path.startswith(s_dir + "/"):
                sampling_groups[s_dir].append(rel_path)
                break

    allowed_sampled: set[str] = set()
    elided_counts: dict[str, int] = {}
    elided_paths: dict[str, list[str]] = {}
    sampled_member_set: set[str] = set()
    for s_dir, group_paths in sampling_groups.items():
        sampled_member_set.update(group_paths)
        chosen, elided_n = select_sampled_paths(group_paths, s_dir, content_sample_limit)
        allowed_sampled.update(chosen)
        if elided_n > 0:
            elided_counts[s_dir] = elided_n
            elided_paths[s_dir] = sorted(p for p in group_paths if p not in chosen)

    selected_candidates = [
        item for item in sorted(candidates, key=lambda x: x[0])
        if not (item[0] in sampled_member_set and item[0] not in allowed_sampled)
    ]

    parsed_fm_map: dict[str, dict] = {}
    if with_parsed_fm:
        md_rel_paths = [
            rel_path for rel_path, _, ext, _ in selected_candidates
            if rel_path.startswith("content/") and ext == ".md"
        ]
        parsed_fm_map = batch_parse_frontmatter(root_dir, md_rel_paths)

    bundled_files: dict[str, dict] = {}
    by_top_dir: dict[str, dict[str, int]] = defaultdict(lambda: {"files": 0, "bytes": 0})

    for rel_path, full_path, ext, explicit_hit in selected_candidates:
        try:
            with open(full_path, "rb") as fb:
                raw_bytes = fb.read()
            raw_sha = hashlib.sha256(raw_bytes).hexdigest()[:16]
            raw_content = raw_bytes.decode("utf-8", errors="replace").lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n").rstrip("\n")
            if not raw_content.strip():
                continue
            content, mode, note = raw_content, "full", None
            internal_links: list[str] = []
            is_content_md = rel_path.startswith("content/") and ext == ".md"
            is_leaf_md = is_content_md and os.path.basename(rel_path) != "_index.md"

            if content_mode == "frontmatter" and is_content_md and not explicit_hit:
                _, raw_body = split_frontmatter(raw_content)
                content, note = extract_frontmatter_only(raw_content)
                if note:
                    mode = "frontmatter"
                    internal_links = extract_internal_links(raw_body)
            elif content_mode == "compact" and is_leaf_md and not explicit_hit:
                _, raw_body = split_frontmatter(raw_content)
                content, note = compact_markdown_content(raw_content)
                if note:
                    mode = "compact"
                    internal_links = extract_internal_links(raw_body)

            if ext == ".toml":
                content = clean_toml_content(content)
                if sample_caches and not explicit_hit and rel_path.startswith("data/") and len(content.encode("utf-8")) > MAX_FULL_TOML_BYTES:
                    content, was_sampled = sample_toml_by_table(content, OVERSIZED_TOML_SAMPLE_ENTRIES)
                    if was_sampled:
                        mode, note = "sampled", f"sampled: >{MAX_FULL_TOML_BYTES // 1024}KB, capped at {OVERSIZED_TOML_SAMPLE_ENTRIES} entries per [[table]]"
            elif ext == ".json" and sample_caches and not explicit_hit and rel_path in SAMPLED_CACHE_JSON_FILES:
                max_k = SAMPLED_CACHE_JSON_FILES[rel_path]
                content, was_sampled = sample_json_object(content, max_k)
                if was_sampled:
                    mode, note = "sampled", f"sampled: auto-generated cache capped at {max_k} top-level keys"

            byte_len = len(content.encode("utf-8"))
            entry: dict = {
                "lang": get_language(ext),
                "bytes": byte_len,
                "lines": content.count("\n") + 1,
                "mode": mode,
                "sha256": raw_sha,
                "content": content,
            }
            if note:
                entry["note"] = note
            if rel_path in bundle_siblings:
                entry["siblings"] = sorted(bundle_siblings[rel_path])
            if rel_path in bundle_og_variants:
                entry["og_variants"] = sorted(set(bundle_og_variants[rel_path]))
            if internal_links:
                entry["internal_links"] = internal_links
            if rel_path in parsed_fm_map:
                entry["fm"] = parsed_fm_map[rel_path]

            bundled_files[rel_path] = entry
            top_dir = rel_path.split("/", 1)[0] if "/" in rel_path else "(root)"
            by_top_dir[top_dir]["files"] += 1
            by_top_dir[top_dir]["bytes"] += byte_len
        except Exception as exc:
            print(f"Warning: skipped {rel_path}: {exc}")

    bundled_set = set(bundled_files.keys())
    fully_bundled_collapsed = {
        f"{cdir}/... ({len(paths)} leaf files collapsed)"
        for cdir, paths in collapsed_content_paths.items()
        if paths and all(p in bundled_set for p in paths)
    }
    unbundled_paths = [
        p for p in map_paths
        if p not in bundled_set and p not in fully_bundled_collapsed
    ]
    fa_meta = get_fa_metadata(root_dir, include_catalog=with_icon_catalog)
    asset_map = {
        "plugin_code_files": sorted(plugin_code_files),
        "collapsed_assets": collapsed_assets,
        **fa_meta,
    }

    return {
        "directory_map": map_paths,
        "unbundled_paths": unbundled_paths,
        "asset_map": asset_map,
        "elided_content": dict(sorted(elided_counts.items())),
        "elided_content_paths": dict(sorted(elided_paths.items())),
        "files": bundled_files,
        "by_top_dir": dict(sorted(by_top_dir.items(), key=lambda kv: -kv[1]["bytes"])),
    }


def render_markdown_bundle(
    git_meta: dict,
    recent_commits: list[dict] | None,
    diagnostics: dict | None,
    data: dict,
    include_prompt: bool,
    full_map: bool,
    prompt_directive: str = AI_DIRECTIVE,
) -> str:
    sections: list[str] = [prompt_directive.rstrip()] if include_prompt else []
    meta_bits = []
    if git_meta.get("branch"):
        commit_str = f"@{git_meta['commit']}" if git_meta.get("commit") else ""
        meta_bits.append(f"Git: `{git_meta['branch']}{commit_str}`")
    if git_meta.get("dirty_files"):
        meta_bits.append(f"Uncommitted: {pluralize(len(git_meta['dirty_files']), 'file')}")
    if data["asset_map"].get("fa_version"):
        meta_bits.append(f"Icons: `{data['asset_map']['fa_version']}`")
    has_excerpts = any(f["mode"] != "full" for f in data["files"].values())
    meta_bits.append(
        "Format: CommonMark dynamic fences (4+ backticks)"
        + ("; excerpted files are marked and must not be overwritten wholesale" if has_excerpts else "")
    )
    sections.append("> *" + " | ".join(meta_bits) + "*\n")

    map_text = "\n".join(data["directory_map"])
    map_fence = make_fence(map_text)
    map_note = "full repository paths" if full_map else "leaf content & bulky non-code assets collapsed into counts; plugin code listed"
    sections.append(f"## DIRECTORY MAP\n> *Structural map of the repository ({map_note}).*\n\n{map_fence}text\n{map_text}\n{map_fence}\n")

    if diagnostics:
        sections.append(render_diagnostics_markdown(diagnostics) + "\n")
    if recent_commits is not None:
        sections.append(render_git_history_markdown(recent_commits) + "\n")

    blocks = ["## CODEBASE SOURCE FILES", ""]
    if not data["files"]:
        blocks.append("> *No files matched the current scope and filter parameters.*")
    else:
        for rel_path, info in data["files"].items():
            fence = make_fence(info["content"])
            blocks.append(f"### `{rel_path}`")
            if info["mode"] != "full" and info.get("note"):
                blocks.append(f"> *Excerpt ({info['note']}) — do not overwrite full file from this excerpt.*")
            if info.get("siblings"):
                blocks.append(f"> *Bundle assets: {', '.join(info['siblings'])}*")
            if info.get("internal_links"):
                blocks.append(f"> *Internal links: {', '.join(info['internal_links'])}*")
            blocks.extend([f"{fence}{info['lang']}", info["content"], fence, ""])
        if data["elided_content"]:
            blocks.append("> **Elided Content Samples (schemas match `archetypes/`):**")
            blocks.extend(f"> - `{s_dir}/`: {count} additional files elided" for s_dir, count in data["elided_content"].items())

    sections.append("\n".join(blocks).rstrip() + "\n")
    return "\n".join(sections)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate an economical AI context bundle (JSON or Markdown) for the ONM Hugo project.")
    parser.add_argument(
        "--preset", choices=list(PRESETS.keys()), default=None,
        help="Workflow preset: 'core' (all layouts/SCSS/JS/config/data/scripts, no content), 'feature' (default: core + 2 compact samples/dir + FA catalog), 'redesign' (core + all compact content + FA catalog), 'bulk-content' (all compact content + parsed FM + archetypes/data/scripts/logic).",
    )
    parser.add_argument(
        "--scope", nargs="+",
        choices=["all", "core", "bulk-content", "layouts", "design", "content", "assets", "config"],
        default=None,
        help="Explicit bundle scopes (overrides --preset scopes; legacy aliases layouts/design/assets/config supported).",
    )
    parser.add_argument("--paths", nargs="+", default=[], help="Explicit relative file paths, folder prefixes, or globs to include (bypasses sampling, compaction & EXCLUDE_BUNDLE_PATHS).")
    parser.add_argument("--since", help="Only bundle files changed since a git ref, 'yesterday', or 'dirty' (includes uncommitted & untracked).")

    hist_group = parser.add_mutually_exclusive_group()
    hist_group.add_argument("--with-git-history", action="store_true", help="Include the last 10 git commits (enabled by default).")
    hist_group.add_argument("--no-git-history", action="store_true", help="Omit git commit history.")

    diag_group = parser.add_mutually_exclusive_group()
    diag_group.add_argument("--with-diagnostics", action="store_true", help="Include Hugo/Node/Python versions + validateContent.js & normalize_content.py snapshots (enabled by default).")
    diag_group.add_argument("--no-diagnostics", action="store_true", help="Skip running validator/normalizer diagnostics.")

    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument("--compact-content", action="store_true", help="Keep _index.md intact; strip prose & code blocks from leaf content/*.md while retaining frontmatter, headings, shortcodes, image embeds & internal links.")
    mode_group.add_argument("--frontmatter-only", action="store_true", help="For content/*.md files, include only frontmatter (plus internal links & sibling assets).")
    mode_group.add_argument("--full-content", action="store_true", help="Include complete uncompacted Markdown bodies for content/*.md files.")

    fm_group = parser.add_mutually_exclusive_group()
    fm_group.add_argument("--with-parsed-fm", action="store_true", help="Attach pre-parsed JSON frontmatter ('fm') on content/*.md entries (auto-enabled in --preset bulk-content).")
    fm_group.add_argument("--no-parsed-fm", action="store_true", help="Disable pre-parsed JSON frontmatter even in --preset bulk-content.")

    icon_group = parser.add_mutually_exclusive_group()
    icon_group.add_argument("--with-icon-catalog", action="store_true", help="Include full vendored Font Awesome SVG icon names in asset_map.fa_icons.")
    icon_group.add_argument("--no-icon-catalog", action="store_true", help="Omit full FA SVG catalog (fa_version is still included).")

    parser.add_argument("--sample-limit", type=int, default=None, help="Max leaf .md files per directory in SAMPLING_DIRS (0 = include all).")
    parser.add_argument("--full-data", action="store_true", help="Include auto-generated JSON caches (github_stars.json, fetched_issues.json) in full; curated data/*.toml files are always full unless >16KB.")
    parser.add_argument("--mode", choices=["code", "spec"], default="code", help="Prompt directive mode: 'code' (default, atomic patch delivery) or 'spec' (architectural spec & contracts for agent handoff).")
    parser.add_argument("--format", choices=["md", "json"], default="json", help="Output format: 'json' (default, zero-parse structure for code execution) or 'md' (CommonMark with dynamic fences).")
    parser.add_argument("-o", "--output", "--out", dest="output", default=None, help="Override output file path (defaults to onm_website_hugo_{code|spec}_bundle.txt for json, .md for md).")
    parser.add_argument("--full-map", action="store_true", help="List all leaf content files individually in directory map instead of collapsing.")
    parser.add_argument("--no-prompt", action="store_true", help="Omit the # SYSTEM PROMPT & CONTEXT directive.")

    clip_group = parser.add_mutually_exclusive_group()
    clip_group.add_argument("--no-clipboard", action="store_true", help="Do not copy the generated bundle file to the clipboard.")
    clip_group.add_argument("--clipboard", action="store_true", help="Copy bundle file to clipboard for pasting (default; --no-clipboard disables).")
    args = parser.parse_args()

    effective_preset = args.preset
    if effective_preset is None and args.scope is None and not args.paths and not args.since:
        effective_preset = "feature"
    preset_cfg = PRESETS.get(effective_preset, {}) if effective_preset else {}

    if args.scope is not None:
        scopes = args.scope
    elif preset_cfg:
        scopes = list(preset_cfg["scopes"])
    elif args.paths:
        scopes = []
    else:
        scopes = ["all"]

    if args.compact_content:
        content_mode = "compact"
    elif args.frontmatter_only:
        content_mode = "frontmatter"
    elif args.full_content:
        content_mode = "full"
    elif args.since:
        content_mode = "full"
    elif preset_cfg:
        content_mode = preset_cfg["content_mode"]
    else:
        content_mode = "full"

    if args.sample_limit is not None:
        content_sample_limit = max(0, args.sample_limit)
    elif args.since:
        content_sample_limit = 0
    elif preset_cfg:
        content_sample_limit = preset_cfg["sample_limit"]
    elif "content" in scopes or "bulk-content" in scopes or content_mode != "full":
        content_sample_limit = 0
    else:
        content_sample_limit = 3

    sample_caches = not args.full_data and not bool(args.since)
    with_parsed_fm = (not args.no_parsed_fm) and (args.with_parsed_fm or bool(preset_cfg.get("parsed_fm", False))) and args.format == "json"
    with_icon_catalog = (not args.no_icon_catalog) and (args.with_icon_catalog or bool(preset_cfg.get("icon_catalog", False)))
    include_git_history = not args.no_git_history
    include_diagnostics = not args.no_diagnostics

    if args.mode == "spec":
        default_out = DEFAULT_SPEC_JSON_OUTPUT if args.format == "json" else DEFAULT_SPEC_MD_OUTPUT
    else:
        default_out = DEFAULT_JSON_OUTPUT if args.format == "json" else DEFAULT_MD_OUTPUT
    active_directive = SPEC_DIRECTIVE if args.mode == "spec" else AI_DIRECTIVE
    if args.format == "json":
        active_directive = active_directive.rstrip() + "\n" + JSON_EXEC_ADDENDUM.strip() + "\n"

    output_file = os.path.abspath(args.output) if args.output else os.path.join(SCRIPT_DIR, default_out)
    extra_excludes: set[str] = set()
    try:
        out_rel = os.path.relpath(output_file, SCRIPT_DIR).replace("\\", "/")
        if not out_rel.startswith(".."):
            extra_excludes.add(out_rel)
    except ValueError:
        pass

    scope_desc = ", ".join(scopes) if scopes else "explicit --paths only"
    preset_tag = f"Preset: {effective_preset}, " if effective_preset else ""
    print(f"Crawling project directory ({preset_tag}Scope: {scope_desc}, Content: {content_mode}, Directive: {args.mode}, Format: {args.format})...")
    git_meta = get_git_metadata(SCRIPT_DIR, extra_excludes)
    recent_commits = get_recent_commits(SCRIPT_DIR) if include_git_history else None
    diagnostics = collect_diagnostics(SCRIPT_DIR) if include_diagnostics else None

    data = gather_project_data(
        SCRIPT_DIR,
        scopes=scopes,
        explicit_paths=args.paths,
        since=args.since,
        content_mode=content_mode,
        content_sample_limit=content_sample_limit,
        sample_caches=sample_caches,
        with_parsed_fm=with_parsed_fm,
        with_icon_catalog=with_icon_catalog,
        full_map=args.full_map,
        extra_exclude_rel_paths=extra_excludes,
    )

    bundled_count = len(data["files"])
    if args.format == "json":
        payload: dict = {
            "schema_version": 3,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "generator": "generate_context.py",
            "git": {**git_meta, **({"recent_commits": recent_commits} if recent_commits is not None else {})},
            "options": {
                "preset": effective_preset, "scopes": scopes, "paths": args.paths, "since": args.since,
                "prompt_mode": args.mode, "content_mode": content_mode, "sample_limit": content_sample_limit,
                "sample_caches": sample_caches, "parsed_fm": with_parsed_fm, "icon_catalog": with_icon_catalog,
                "diagnostics": include_diagnostics, "full_map": args.full_map,
            },
            "stats": {"bundled_files": bundled_count, "by_top_dir": data["by_top_dir"], "elided_content": data["elided_content"]},
            **({"diagnostics": diagnostics} if diagnostics is not None else {}),
            "system_prompt": "" if args.no_prompt else active_directive.strip(),
            "unbundled_paths": data["unbundled_paths"],
            "asset_map": data["asset_map"],
            **({"elided_content_paths": data["elided_content_paths"]} if data["elided_content_paths"] else {}),
            "files": data["files"],
        }
        output = json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"
    else:
        output = render_markdown_bundle(
            git_meta, recent_commits, diagnostics, data,
            include_prompt=not args.no_prompt, full_map=args.full_map, prompt_directive=active_directive,
        )

    if os.path.dirname(output_file):
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(output)

    size_kb = len(output.encode("utf-8")) / 1024
    est_tokens = len(output) // 4
    print(f"Context generation complete -> {output_file}")
    print(f"Summary: {bundled_count} files bundled, {size_kb:.1f} KB, ~{est_tokens:,} est. tokens")
    if data["by_top_dir"]:
        breakdown = ", ".join(f"{d} {info['bytes'] / 1024:.1f} KB ({info['files']})" for d, info in list(data["by_top_dir"].items())[:8])
        print(f"Breakdown: {breakdown}")
    if not args.no_clipboard:
        copied, detail = copy_file_to_clipboard(output_file)
        if copied:
            print(f"Copied file to clipboard via {detail} (paste directly to attach).")
        else:
            print(f"Note: Could not copy file to clipboard ({detail}).")


if __name__ == "__main__":
    main()
