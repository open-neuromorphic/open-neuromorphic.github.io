#!/usr/bin/env python3

import argparse
import json
import os
import re
import subprocess

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "onm_website_hugo_code_bundle.md")

EXCLUDE_DIRS = {
    ".git", ".cache", "node_modules", "public", "resources", "tmp",
    "__pycache__", ".idea", ".vscode", "venv", ".venv"
}

EXCLUDE_PATHS = {
    "assets/images",
    "assets/plugins",
    "static/plugins",
    "static/images",
    "static/assets"
}

EXCLUDE_FILES = {
    ".DS_Store", "hugo_stats.json", ".hugo_build.lock",
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    "content_tagging_sheet.csv", "ai_context.md",
    "onm_website_hugo_code_bundle.md",
    "LICENSE", "CODE_OF_CONDUCT.md", "CONTRIBUTING.md",
    "readme.md", "CONTRIBUTING-Staging.MD", "theme.toml",
    "flake.nix", "flake.lock", ".markdownlint.json",
    ".prettierrc", ".jshintrc"
}

EXCLUDE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif",
    ".svg", ".ico", ".pdf", ".mp4", ".lock"
}

LAYOUT_EXTENSIONS = {
    ".html", ".md", ".toml", ".yaml", ".yml",
    ".json", ".js", ".ts", ".scss", ".css",
    ".xml", ".mod", ".template"
}

SCRIPTING_EXTENSIONS = {".py", ".sh"}

LAYOUT_CORE_FILES = {
    "ARCHITECTURE.md",
    "generate_context.py",
    "hugo.toml",
    "package.json",
    "postcss.config.js",
    "tailwind.config.js",
    "data/community_projects.toml",
    "data/endorsements.toml",
    "data/event-types.toml",
    "data/homepage.toml",
    "data/nav_sidebars.toml",
    "data/recurring_events.toml",
    "data/redirects.toml",
    "data/social.json",
    "data/supporters.toml",
    "data/theme.json",
    "data/town_halls.toml",
    "data/used_icons.yml",
}

LAYOUT_SCRIPTS_EXCLUDE = {
    "scripts/extract_transcripts.py",
    "scripts/prep_rebuild_contnet.py",
}

LAYOUT_CORE_PREFIXES = (
    "layouts/",
    "archetypes/",
    "assets/js/",
    "config/_default/",
    "scripts/",
    ".github/ISSUE_TEMPLATE/",
    ".github/workflows/",
)

DESIGN_CORE_FILES = {
    "ARCHITECTURE.md",
    "generate_context.py",
    "hugo.toml",
    "postcss.config.js",
    "tailwind.config.js",
    "data/theme.json",
    "data/used_icons.yml",
}

DESIGN_CORE_PREFIXES = (
    "layouts/",
    "assets/scss/",
    "assets/js/",
    "assets/og-template/",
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

SAMPLED_DATA_FILES = {
    "data/community_projects.toml": 2,
    "data/endorsements.toml": 2,
    "data/redirects.toml": 3,
    "data/supporters.toml": 2,
    "data/town_halls.toml": 2,
}

SAMPLED_JSON_FILES = {
    "data/fetched_issues.json": 2,
    "data/github_stars.json": 5,
}


def get_language(ext: str) -> str:
    mapping = {
        "py": "python",
        "js": "javascript",
        "ts": "typescript",
        "md": "markdown",
        "yml": "yaml",
        "sh": "bash"
    }
    cleaned_ext = ext.lower().strip(".")
    return mapping.get(cleaned_ext, cleaned_ext)


def get_changed_files_since(git_ref: str) -> set:
    changed = set()
    try:
        if git_ref.lower() == "yesterday":
            cmd = ["git", "log", "--since=24 hours ago", "--name-only", "--pretty=format:"]
        else:
            cmd = ["git", "diff", "--name-only", git_ref, "HEAD"]
        res = subprocess.run(cmd, capture_output=True, text=True, cwd=SCRIPT_DIR)
        if res.returncode == 0:
            changed.update(line.strip() for line in res.stdout.splitlines() if line.strip())
        status_res = subprocess.run(
            ["git", "status", "--porcelain", "-uall"],
            capture_output=True, text=True, cwd=SCRIPT_DIR
        )
        if status_res.returncode == 0:
            for line in status_res.stdout.splitlines():
                if len(line) > 3:
                    path_part = line[3:].strip()
                    if " -> " in path_part:
                        path_part = path_part.split(" -> ")[-1]
                    changed.add(path_part)
    except Exception as e:
        print(f"Warning: Failed to fetch diff for '--since {git_ref}': {e}")
    return changed


def _match_scope(rel_path: str, scope: str) -> bool:
    if scope == "all":
        return True
    parts = rel_path.split("/")
    root_dir = parts[0]
    if scope == "layouts":
        if rel_path in LAYOUT_SCRIPTS_EXCLUDE:
            return False
        return rel_path in LAYOUT_CORE_FILES or rel_path.startswith(LAYOUT_CORE_PREFIXES)
    elif scope == "design":
        return rel_path in DESIGN_CORE_FILES or rel_path.startswith(DESIGN_CORE_PREFIXES)
    elif scope == "content":
        return root_dir == "content"
    elif scope == "assets":
        return root_dir in ("assets", "static")
    elif scope == "config":
        return root_dir in ("config", "data", "scripts", ".github") or rel_path in ("hugo.toml", "package.json", "tailwind.config.js", "postcss.config.js", "generate_context.py")
    return True


def is_in_scope(rel_path: str, scopes: list[str]) -> bool:
    return any(_match_scope(rel_path, scope) for scope in scopes)


def extract_frontmatter_only(content: str) -> str:
    for delim in ("---", "+++"):
        if content.startswith(delim):
            end = content.find(f"\n{delim}", len(delim))
            if end != -1:
                return content[:end + len(delim) + 1]
    return content


def clean_toml_content(content: str) -> str:
    lines = content.splitlines()
    cleaned = [line for line in lines if not re.match(r'^\s*#{10,}', line)]
    return "\n".join(cleaned)


def sample_toml_by_table(content: str, max_per_table: int) -> str:
    lines = content.splitlines()
    out = []
    counts = {}
    skipping = False
    elided_tables = set()
    for line in lines:
        m = re.match(r'^\s*\[\[([^\]]+)\]\]', line)
        if m:
            table_name = m.group(1).strip()
            counts[table_name] = counts.get(table_name, 0) + 1
            if counts[table_name] > max_per_table:
                if table_name not in elided_tables:
                    out.append(f"# ... (additional [[{table_name}]] entries elided)")
                    elided_tables.add(table_name)
                skipping = True
                continue
            skipping = False
        elif re.match(r'^\s*\[[^\[][^\]]*\]', line):
            skipping = False
        elif skipping:
            continue
        out.append(line)
    return "\n".join(out)


def sample_json_object(content: str, max_keys: int) -> str:
    try:
        data = json.loads(content)
    except Exception:
        return content
    if not isinstance(data, dict) or len(data) <= max_keys:
        return content
    sampled = {}
    for i, (k, v) in enumerate(data.items()):
        if i >= max_keys:
            break
        sampled[k] = v
    sampled["_elided"] = f"{len(data) - max_keys} additional entries elided"
    return json.dumps(sampled, indent=2)


def build_git_history_section() -> str:
    lines = [
        "## RECENT ACTIVITY LOG (Git History)",
        "> *The following are the most recent commits. Understanding the WHY and GOAL of these changes helps prevent regressions.*",
        ""
    ]
    try:
        fmt = "--pretty=format:---COMMIT---%n%cd | [%h] %s"
        result = subprocess.run(
            ["git", "log", "-n", "10", "--name-status", fmt, "--date=format:%Y-%m-%d %H:%M"],
            capture_output=True, text=True, cwd=SCRIPT_DIR, check=True
        )
        if not result.stdout.strip():
            lines.append("*No git history found.*")
        else:
            commits = result.stdout.strip().split("---COMMIT---")
            for commit in commits:
                commit = commit.strip()
                if not commit:
                    continue
                parts = commit.split('\n')
                lines.append(f"**{parts[0]}**")
                files_modified = []
                for body_line in parts[1:]:
                    body_line = body_line.strip()
                    if not body_line:
                        continue
                    if re.match(r'^[A-Z]\s+(.+)', body_line):
                        files_modified.append(f"  - `{body_line}`")
                if files_modified:
                    lines.append("\n**Files Updated:**")
                    lines.extend(files_modified)
                lines.append("")
    except Exception as e:
        lines.append(f"*(Could not read git history: {e})*")
    return "\n".join(lines)


def gather_project_data(
    root_dir: str,
    scopes: list[str],
    since: str = None,
    frontmatter_only: bool = False,
    content_sample_limit: int = 3,
    sample_data: bool = True,
    exclude_output_file: str = None,
) -> tuple[str, str, int]:
    changed_files = get_changed_files_since(since) if since else None
    excluded_files = set(EXCLUDE_FILES)
    if exclude_output_file:
        excluded_files.add(os.path.basename(exclude_output_file))
    map_paths = []
    collapsed_counts = {}
    bundled_blocks = []
    bundled_count = 0
    sampling_counts = {}
    elided_counts = {}

    for root, dirs, files in os.walk(root_dir):
        new_dirs = []
        for d in sorted(dirs):
            full_dir = os.path.join(root, d)
            rel_dir = os.path.relpath(full_dir, root_dir).replace("\\", "/")
            if d not in EXCLUDE_DIRS and not any(rel_dir.startswith(ep) for ep in EXCLUDE_PATHS):
                new_dirs.append(d)
        dirs[:] = new_dirs

        for f in sorted(files):
            if f in excluded_files:
                continue

            ext = os.path.splitext(f)[1].lower().strip()
            if ext in EXCLUDE_EXTENSIONS:
                continue

            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, root_dir).replace("\\", "/")

            if rel_path.startswith("content/blog/") and (
                ext in {".json", ".csv", ".ipynb", ".py", ".sh", ".txt"} or f == "Dockerfile"
            ):
                continue

            collapsed_target = None
            if f != "_index.md":
                for cdir in COLLAPSE_MAP_DIRS:
                    if rel_path.startswith(cdir + "/"):
                        collapsed_target = cdir
                        break
            if collapsed_target:
                collapsed_counts[collapsed_target] = collapsed_counts.get(collapsed_target, 0) + 1
            else:
                map_paths.append(rel_path)

            if changed_files is not None and rel_path not in changed_files:
                continue
            if not is_in_scope(rel_path, scopes):
                continue

            if ext in SCRIPTING_EXTENSIONS and not (rel_path.startswith("scripts/") or rel_path == "generate_context.py"):
                continue
            if ext not in LAYOUT_EXTENSIONS and ext not in SCRIPTING_EXTENSIONS:
                continue

            elided = False
            if content_sample_limit > 0:
                for s_dir in SAMPLING_DIRS:
                    if rel_path.startswith(s_dir + "/") and f != "_index.md" and ext == ".md":
                        sampling_counts[s_dir] = sampling_counts.get(s_dir, 0) + 1
                        if sampling_counts[s_dir] > content_sample_limit:
                            elided_counts[s_dir] = elided_counts.get(s_dir, 0) + 1
                            elided = True
                        break
            if elided:
                continue

            try:
                with open(full_path, "r", encoding="utf-8", errors="replace") as file:
                    content = file.read().strip()
                if not content:
                    continue

                if frontmatter_only and rel_path.startswith("content/") and ext == ".md":
                    content = extract_frontmatter_only(content)
                if ext == ".toml":
                    content = clean_toml_content(content)
                    if sample_data and rel_path in SAMPLED_DATA_FILES:
                        content = sample_toml_by_table(content, SAMPLED_DATA_FILES[rel_path])
                elif ext == ".json" and sample_data and rel_path in SAMPLED_JSON_FILES:
                    content = sample_json_object(content, SAMPLED_JSON_FILES[rel_path])

                lang = get_language(ext)
                bundled_blocks.extend([f"### `{rel_path}`", f"```{lang}", content, "```", ""])
                bundled_count += 1
            except Exception:
                pass

    for cdir in sorted(collapsed_counts):
        map_paths.append(f"{cdir}/... ({collapsed_counts[cdir]} leaf files collapsed)")
    map_paths.sort()

    map_str = "## DIRECTORY MAP\n> *Structural map of the repository (leaf content files collapsed into counts).*\n\n```text\n" + "\n".join(map_paths) + "\n```\n"

    bundle_str = "## CODEBASE SOURCE FILES\n\n"
    if bundled_count == 0:
        bundle_str += "> *No files matched the current scope and filter parameters.*\n"
    else:
        bundle_str += "\n".join(bundled_blocks)
        if elided_counts:
            bundle_str += "\n> **Elided Content Samples (schemas match `archetypes/`):**\n"
            for s_dir in sorted(elided_counts):
                bundle_str += f"> - `{s_dir}/`: {elided_counts[s_dir]} additional files elided\n"

    return map_str, bundle_str, bundled_count


def main():
    parser = argparse.ArgumentParser(description="Generate an economical AI context file for the ONM Hugo project.")
    parser.add_argument(
        "--scope",
        nargs="+",
        choices=["all", "layouts", "design", "content", "assets", "config"],
        default=["all"],
    )
    parser.add_argument("--since", help="Only bundle files modified since a commit SHA or 'yesterday'.")
    parser.add_argument("--with-git-history", action="store_true", help="Include the last 10 git commits in the prompt.")
    parser.add_argument("--frontmatter-only", action="store_true", help="For content .md files, include only frontmatter to save tokens.")
    parser.add_argument(
        "--sample-limit",
        type=int,
        default=None,
        help="Max leaf .md files per directory in SAMPLING_DIRS (default: 0 when 'content' is in --scope, otherwise 3; 0 disables data sampling too).",
    )
    parser.add_argument(
        "--mode",
        choices=["code", "spec"],
        default="code",
        help="Prompt directive mode: 'code' (complete files/heredoc scripts) or 'spec' (architectural spec & contracts for coding-agent handoff).",
    )
    parser.add_argument(
        "--out",
        default=None,
        help="Optional custom output file path (default: onm_website_hugo_code_bundle.md in repo root).",
    )
    args = parser.parse_args()

    output_file = (
        os.path.abspath(args.out)
        if args.out
        else (
            os.path.join(SCRIPT_DIR, "onm_website_hugo_spec_bundle.md")
            if args.mode == "spec"
            else OUTPUT_FILE
        )
    )
    os.makedirs(os.path.dirname(output_file), exist_ok=True)

    if args.sample_limit is not None:
        content_sample_limit = max(0, args.sample_limit)
        sample_data = args.sample_limit != 0
    elif "content" in args.scope:
        content_sample_limit = 0
        sample_data = True
    else:
        content_sample_limit = 3
        sample_data = True

    if args.mode == "spec":
        ai_directive = """# SYSTEM PROMPT & CONTEXT (AGENT HANDOFF / SPEC MODE)

STACK: Hugo (Extended v0.163+, v0.146+ layout structure: layouts/_partials, layouts/_shortcodes, layouts/_markup, root layouts/) + TailwindCSS + 9-file layered SCSS (`assets/scss/`). Templates: Go HTML. Content: Markdown+YAML frontmatter (contributor slugs + ISO 8601 start_datetime/end_datetime). Data: TOML/JSON. Automation: Node.js + Python 3.

RULES (AGENT HANDOFF / ARCHITECTURAL SPEC MODE):
1. Purpose: This bundle is used for full-repo architectural design, high-coupling layout/data refactoring, or exhaustive auditing before handing off implementation to a coding agent (Antigravity) with direct filesystem, Hugo build, and Chrome DevTools access.
2. Do NOT output giant bash heredoc scripts, full-file dumps, or commit messages unless explicitly requested. Instead provide:
   - Exact layout/partial/data contracts and affected file paths.
   - Hugo/SCSS/JS edge cases (including dark/light mode, `partialCached` keys, `data/used_icons.yml`, and frontmatter schema constraints).
   - Verification checklist (`hugo --gc --minify --cleanDestinationDir --printPathWarnings`, `node scripts/validateContent.js --strict`, dark/light visual checks).
3. Hugo invariants to uphold:
   - Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
   - Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` (never `relLangURL`).
   - Keep business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) with strict `dict`/`Page` input contracts.
   - Register Font Awesome SVG icons in `data/used_icons.yml` and place component CSS in `@layer components` inside `assets/scss/`.
   - No decorative comment blocks (`// ---` or `{{/* ---`).
"""
    else:
        ai_directive = """# SYSTEM PROMPT & CONTEXT

STACK: Hugo (Extended v0.163+, v0.146+ layout structure: layouts/_partials, layouts/_shortcodes, layouts/_markup, root layouts/) + TailwindCSS + 9-file layered SCSS (`assets/scss/`). Templates: Go HTML. Content: Markdown+YAML frontmatter (contributor slugs + ISO 8601 start_datetime/end_datetime). Data: TOML/JSON. Automation: Node.js + Python 3.

RULES:
1. No decorative comment blocks (e.g., `// ---` or `{{/* ---`). CI enforces this. Keep code dense.
2. Always output complete file content — never truncated snippets or raw diffs.
3. Delivery format:
   - Single-file edit: one complete code block with the filename as header immediately above.
   - Multi-file template/code edits: provide a self-contained bash script using single-quoted heredocs (`<<'__HUGO_FILE_EOF__'`) writing complete files so changes can be applied from CLI and inspected via `git diff`.
   - Bulk content/front-matter migrations: provide a Python 3 stdlib-compatible script (dry-run by default, `--apply` to write) so large refactors run deterministically without manual IDE edits.
4. Hugo conventions:
   - Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
   - Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` — never `relLangURL`.
   - Keep business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) with strict `dict`/`Page` input contracts.
   - Register all Font Awesome SVG icons in `data/used_icons.yml` and place component CSS in `@layer components` inside `assets/scss/`.
5. Always include verification commands (`hugo --gc --minify --cleanDestinationDir --printPathWarnings`, `node scripts/validateContent.js --strict`, `python3 scripts/normalize_content.py`) and end every response with a commit message stating WHY and GOAL.
"""

    print(f"Crawling project directory (Scope: {', '.join(args.scope)}, Mode: {args.mode})...")
    git_history_str = build_git_history_section() + "\n" if args.with_git_history else ""

    dir_map_str, bundle_str, bundled_count = gather_project_data(
        SCRIPT_DIR,
        args.scope,
        args.since,
        args.frontmatter_only,
        content_sample_limit,
        sample_data,
        exclude_output_file=output_file,
    )

    output = "\n".join([ai_directive, dir_map_str, git_history_str, bundle_str])
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(output)

    size_kb = len(output.encode("utf-8")) / 1024
    est_tokens = len(output) // 4
    print(f"Context generation complete! -> {output_file} ({bundled_count} files bundled, {size_kb:.1f} KB, ~{est_tokens:,} est. tokens)")


if __name__ == "__main__":
    main()
