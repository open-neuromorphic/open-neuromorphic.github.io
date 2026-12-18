import argparse
from pathlib import Path
import re
import sys

ROOT = Path(".")
CONTENT = ROOT / "content"

SECTION_CASCADES = {
    "content/workshops/_index.md": "workshops",
    "content/neuromorphic-computing/student-talks/_index.md": "student-talks",
    "content/neuromorphic-computing/hacking-hours/_index.md": "hacking-hours",
    "content/neuromorphic-computing/hardware/_index.md": "neuromorphic-hardware",
    "content/neuromorphic-computing/software/_index.md": "neuromorphic-software",
    "content/neuromorphic-computing/initiatives/_index.md": "initiatives",
    "content/neuromorphic-computing/community-resources/_index.md": "community-resources",
    "content/neuromorphic-computing/research/papers/_index.md": "research-papers",
}

PERSON_KEYS = {"author", "maintainer", "maintainers", "program_lead"}


def split_front_matter(text: str):
    newline = "\r\n" if "\r\n" in text else "\n"
    for kind, delim in (("yaml", "---"), ("toml", "+++")):
        prefix = delim + newline
        if text.startswith(prefix):
            end_marker = newline + delim + newline
            idx = text.find(end_marker, len(prefix))
            if idx != -1:
                fm_raw = text[len(prefix) : idx]
                body = text[idx + len(end_marker) :]
                return kind, fm_raw.splitlines(), body, newline, delim
            end_eof = newline + delim
            if text.endswith(end_eof):
                fm_raw = text[len(prefix) : -len(end_eof)]
                return kind, fm_raw.splitlines(), "", newline, delim
    return None, None, text, newline, None


def split_value_and_comment(raw: str):
    in_single = False
    in_double = False
    escape = False
    for i, ch in enumerate(raw):
        if escape:
            escape = False
            continue
        if ch == "\\" and in_double:
            escape = True
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif ch == "#" and not in_single and not in_double:
            if i == 0 or raw[i - 1].isspace():
                return raw[:i].strip(), " " + raw[i:].rstrip()
    return raw.strip(), ""


def unquote(val: str) -> str:
    val = val.strip()
    if len(val) >= 2 and ((val[0] == '"' and val[-1] == '"') or (val[0] == "'" and val[-1] == "'")):
        return val[1:-1]
    return val


def quote_yaml(val: str) -> str:
    escaped = val.replace('"', '\\"')
    return f'"{escaped}"'


def resolve_person_token(val: str, slugs: set, title_to_slug: dict) -> str:
    clean = val.strip()
    if not clean or clean in slugs:
        return clean
    return title_to_slug.get(clean.lower(), clean)


def build_contributor_map():
    slugs = set()
    title_to_slug = {}
    contributors_dir = CONTENT / "contributors"
    for idx in sorted(contributors_dir.glob("*/index.md")):
        slug = idx.parent.name
        slugs.add(slug)
        kind, lines, _, _, _ = split_front_matter(idx.read_text(encoding="utf-8"))
        if kind == "yaml" and lines:
            for ln in lines:
                m = re.match(r"^title\s*:\s*(.+)$", ln)
                if m:
                    val, _ = split_value_and_comment(m.group(1))
                    title = unquote(val).strip()
                    if title:
                        title_to_slug[title.lower()] = slug
                    break
    return slugs, title_to_slug


def split_inline_items(inner: str):
    items = []
    buf = []
    in_single = False
    in_double = False
    escape = False
    for ch in inner:
        if escape:
            buf.append(ch)
            escape = False
            continue
        if ch == "\\" and in_double:
            buf.append(ch)
            escape = True
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
            buf.append(ch)
        elif ch == '"' and not in_single:
            in_double = not in_double
            buf.append(ch)
        elif ch == "," and not in_single and not in_double:
            items.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        items.append("".join(buf).strip())
    return items


def normalize_inline_list(val_part: str, slugs: set, title_to_slug: dict):
    inner = val_part[1:-1].strip()
    if not inner:
        return val_part, False
    raw_items = split_inline_items(inner)
    new_items = []
    changed = False
    for item in raw_items:
        if not item:
            continue
        uq = unquote(item)
        resolved = resolve_person_token(uq, slugs, title_to_slug)
        if resolved != uq:
            changed = True
            new_items.append(quote_yaml(resolved))
        else:
            new_items.append(item)
    return "[" + ", ".join(new_items) + "]", changed


def normalize_yaml(lines, slugs: set, title_to_slug: dict, cascade_type: str | None):
    out = []
    changed = False
    current_key = None
    in_production_credits = False
    in_contributors = False
    in_active_contributors = False
    in_active_names = False
    has_cascade = any(re.match(r"^cascade\s*:", ln) for ln in lines)

    for line in lines:
        if not line.strip() or line.lstrip().startswith("#"):
            out.append(line)
            continue

        m_top = re.match(r"^([A-Za-z0-9_-]+)\s*:(.*)$", line)
        if m_top:
            key, rest = m_top.group(1), m_top.group(2)
            if key == "date-end":
                key = "date_end"
                line = f"date_end:{rest}"
                changed = True

            val_part, comment_part = split_value_and_comment(rest)
            if key == "layout" and unquote(val_part) == "community_projects":
                line = f"layout: {quote_yaml('community-projects')}{comment_part}"
                changed = True
                out.append(line)
                current_key = None
                in_production_credits = False
                in_contributors = False
                in_active_contributors = False
                in_active_names = False
                continue

            in_production_credits = key == "production_credits"
            in_contributors = key == "contributors"
            in_active_contributors = key == "active_contributors"
            in_active_names = False
            current_key = key

            if key in PERSON_KEYS and val_part:
                if val_part.startswith("[") and val_part.endswith("]"):
                    new_list, list_changed = normalize_inline_list(val_part, slugs, title_to_slug)
                    if list_changed:
                        line = f"{key}: {new_list}{comment_part}"
                        changed = True
                    out.append(line)
                    current_key = None
                    continue

                uq = unquote(val_part)
                if uq not in ("null", "~", ""):
                    resolved = resolve_person_token(uq, slugs, title_to_slug)
                    if key == "author":
                        out.append(f"author:{comment_part}")
                        out.append(f"  - {quote_yaml(resolved)}")
                        changed = True
                        current_key = None
                        continue
                    if resolved != uq:
                        out.append(f"{key}: {quote_yaml(resolved)}{comment_part}")
                        changed = True
                        current_key = None
                        continue
                current_key = None

            out.append(line)
            continue

        if current_key in PERSON_KEYS:
            m_item = re.match(r"^(\s*-\s+)(.+)$", line)
            if m_item:
                prefix, item_rest = m_item.group(1), m_item.group(2)
                val_part, comment_part = split_value_and_comment(item_rest)
                uq = unquote(val_part)
                resolved = resolve_person_token(uq, slugs, title_to_slug)
                if resolved != uq:
                    line = f"{prefix}{quote_yaml(resolved)}{comment_part}"
                    changed = True
                out.append(line)
                continue

        if in_production_credits:
            m_name = re.match(r"^(\s*(?:-\s+)?name\s*:\s*)(.+)$", line)
            if m_name:
                prefix, item_rest = m_name.group(1), m_name.group(2)
                val_part, comment_part = split_value_and_comment(item_rest)
                uq = unquote(val_part)
                resolved = resolve_person_token(uq, slugs, title_to_slug)
                if resolved != uq:
                    line = f"{prefix}{quote_yaml(resolved)}{comment_part}"
                    changed = True
                out.append(line)
                continue

        if in_contributors:
            m_slug = re.match(r"^(\s*(?:-\s+)?(?:slug|name)\s*:\s*)(.+)$", line)
            if m_slug:
                prefix, item_rest = m_slug.group(1), m_slug.group(2)
                val_part, comment_part = split_value_and_comment(item_rest)
                uq = unquote(val_part)
                resolved = resolve_person_token(uq, slugs, title_to_slug)
                if resolved != uq:
                    new_prefix = re.sub(r"name\s*:\s*$", "slug: ", prefix)
                    line = f"{new_prefix}{quote_yaml(resolved)}{comment_part}"
                    changed = True
                out.append(line)
                continue

        if in_active_contributors:
            m_names_key = re.match(r"^(\s*(?:-\s+)?names\s*:\s*)(.*)$", line)
            if m_names_key:
                prefix, item_rest = m_names_key.group(1), m_names_key.group(2)
                val_part, comment_part = split_value_and_comment(item_rest)
                if val_part.startswith("[") and val_part.endswith("]"):
                    new_list, list_changed = normalize_inline_list(val_part, slugs, title_to_slug)
                    if list_changed:
                        line = f"{prefix}{new_list}{comment_part}"
                        changed = True
                    in_active_names = False
                elif not val_part:
                    in_active_names = True
                else:
                    in_active_names = False
                out.append(line)
                continue

            m_nested_key = re.match(r"^(\s*(?:-\s+)?[A-Za-z0-9_-]+\s*:\s*)(.*)$", line)
            if m_nested_key:
                in_active_names = False
                m_role_name = re.match(r"^(\s*(?:-\s+)?name\s*:\s*)(.+)$", line)
                if m_role_name:
                    prefix, item_rest = m_role_name.group(1), m_role_name.group(2)
                    val_part, comment_part = split_value_and_comment(item_rest)
                    uq = unquote(val_part)
                    resolved = resolve_person_token(uq, slugs, title_to_slug)
                    if resolved != uq:
                        line = f"{prefix}{quote_yaml(resolved)}{comment_part}"
                        changed = True
                out.append(line)
                continue

            if in_active_names:
                m_item = re.match(r"^(\s*-\s+)(.+)$", line)
                if m_item:
                    prefix, item_rest = m_item.group(1), m_item.group(2)
                    val_part, comment_part = split_value_and_comment(item_rest)
                    uq = unquote(val_part)
                    resolved = resolve_person_token(uq, slugs, title_to_slug)
                    if resolved != uq:
                        line = f"{prefix}{quote_yaml(resolved)}{comment_part}"
                        changed = True
                    out.append(line)
                    continue

        out.append(line)

    if cascade_type and not has_cascade:
        out.append("cascade:")
        out.append(f"  type: {quote_yaml(cascade_type)}")
        changed = True

    return out, changed


def normalize_toml(lines, cascade_type: str | None):
    if not cascade_type:
        return lines, False
    has_cascade = any(re.match(r"^\[cascade\]", ln.strip()) for ln in lines)
    if has_cascade:
        return lines, False
    out = list(lines)
    if out and out[-1].strip():
        out.append("")
    out.append("[cascade]")
    out.append(f'type = "{cascade_type}"')
    return out, True


def main() -> int:
    parser = argparse.ArgumentParser(description="Normalize Hugo front matter (dry-run by default).")
    parser.add_argument("--apply", action="store_true", help="Write normalized front matter to disk.")
    args = parser.parse_args()

    slugs, title_to_slug = build_contributor_map()
    modified = []

    for md in sorted(CONTENT.rglob("*.md")):
        rel = md.relative_to(ROOT).as_posix()
        text = md.read_text(encoding="utf-8")
        kind, lines, body, newline, delim = split_front_matter(text)
        if not kind or lines is None:
            continue

        cascade_type = SECTION_CASCADES.get(rel)
        if kind == "yaml":
            new_lines, changed = normalize_yaml(lines, slugs, title_to_slug, cascade_type)
        elif kind == "toml":
            new_lines, changed = normalize_toml(lines, cascade_type)
        else:
            continue

        if changed:
            modified.append(rel)
            if args.apply:
                new_fm = newline.join(new_lines)
                new_text = f"{delim}{newline}{new_fm}{newline}{delim}{newline}{body}"
                md.write_text(new_text, encoding="utf-8")

    mode = "APPLIED" if args.apply else "DRY-RUN"
    print(f"[{mode}] Files needing normalization: {len(modified)}")
    for path in modified:
        print(f"  - {path}")
    if modified and not args.apply:
        print("Re-run with --apply to write changes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
