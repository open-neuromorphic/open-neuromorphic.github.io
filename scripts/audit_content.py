import argparse
import json
from pathlib import Path
import re
import sys

try:
    import yaml
except ImportError:
    yaml = None

try:
    import tomllib
except ImportError:
    tomllib = None

ROOT = Path(".")
CONTENT = ROOT / "content"

REQUIRED_SITE_LINKS = (
    "github_repo",
    "github_dev_content",
    "github_edit_content",
    "github_issues",
    "github_new_issue",
    "discord_invite",
    "youtube_channel",
    "contact_email",
)


def strip_yaml_comment(val: str) -> str:
    in_quote = None
    escaped = False
    for i, ch in enumerate(val):
        if escaped:
            escaped = False
            continue
        if ch == "\\" and in_quote == '"':
            escaped = True
            continue
        if ch in ('"', "'"):
            if in_quote is None:
                in_quote = ch
            elif in_quote == ch:
                in_quote = None
        elif ch == "#" and in_quote is None and (i == 0 or val[i - 1].isspace()):
            return val[:i].strip()
    return val.strip()


def coerce_yaml_scalar(val: str):
    cleaned = strip_yaml_comment(val)
    if (cleaned.startswith('"') and cleaned.endswith('"')) or (cleaned.startswith("'") and cleaned.endswith("'")):
        return cleaned[1:-1]
    low = cleaned.lower()
    if low == "true":
        return True
    if low == "false":
        return False
    return cleaned


def parse_front_matter(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    if text.startswith("+++"):
        parts = text.split("+++", 2)
        if len(parts) < 3:
            return {}
        raw = parts[1]
        if tomllib is not None:
            return tomllib.loads(raw) or {}
        data = {}
        section = None
        for line in raw.splitlines():
            stripped = strip_yaml_comment(line.strip())
            if not stripped:
                continue
            if stripped.startswith("[") and stripped.endswith("]"):
                section = stripped[1:-1].strip()
                if section not in data or not isinstance(data[section], dict):
                    data[section] = {}
                continue
            if "=" in stripped:
                k, v = stripped.split("=", 1)
                k = k.strip()
                v = coerce_yaml_scalar(v)
                if section and isinstance(data.get(section), dict):
                    data[section][k] = v
                else:
                    data[k] = v
        return data

    if not text.startswith("---"):
        return {}
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}
    raw = parts[1]
    if yaml is not None:
        return yaml.safe_load(raw) or {}

    data = {}
    current_key = None
    lines = raw.splitlines()
    for idx, line in enumerate(lines):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if re.match(r"^[A-Za-z0-9_-]+\s*:", line):
            k, v_raw = line.split(":", 1)
            k = k.strip()
            v_clean = strip_yaml_comment(v_raw)
            if v_clean == "":
                next_non_empty = next(
                    (l for l in lines[idx + 1 :] if l.strip() and not l.lstrip().startswith("#")),
                    "",
                )
                if next_non_empty.lstrip().startswith("- "):
                    data[k] = []
                elif next_non_empty.startswith((" ", "\t")):
                    data[k] = {}
                else:
                    data[k] = None
                current_key = k
            elif v_clean.startswith("[") and v_clean.endswith("]"):
                items = [coerce_yaml_scalar(i) for i in v_clean[1:-1].split(",") if i.strip()]
                data[k] = items
                current_key = None
            else:
                data[k] = coerce_yaml_scalar(v_raw)
                current_key = None
        elif current_key and line.lstrip().startswith("- "):
            item = line.lstrip()[2:].strip()
            if isinstance(data.get(current_key), list):
                if ":" in item and not item.startswith(('"', "'")):
                    sub_k, sub_v = item.split(":", 1)
                    data[current_key].append({sub_k.strip(): coerce_yaml_scalar(sub_v)})
                else:
                    data[current_key].append(coerce_yaml_scalar(item))
        elif current_key and line.startswith((" ", "\t")) and ":" in line:
            sub_k, sub_v = line.strip().split(":", 1)
            target = data.get(current_key)
            if isinstance(target, dict):
                target[sub_k.strip()] = coerce_yaml_scalar(sub_v)
            elif isinstance(target, list) and target and isinstance(target[-1], dict):
                target[-1][sub_k.strip()] = coerce_yaml_scalar(sub_v)
    return data


def get_cascaded_type(md: Path, index_cache: dict[Path, dict]) -> str | None:
    cur = md.parent
    while True:
        idx = cur / "_index.md"
        if idx.exists():
            if cur not in index_cache:
                index_cache[cur] = parse_front_matter(idx)
            fm = index_cache[cur]
            cascade = fm.get("cascade")
            if isinstance(cascade, dict) and cascade.get("type"):
                return str(cascade["type"]).strip()
            if isinstance(cascade, list):
                for item in cascade:
                    if isinstance(item, dict) and item.get("type") and "_target" not in item:
                        return str(item["type"]).strip()
        if cur == CONTENT or cur == ROOT or cur == cur.parent:
            break
        cur = cur.parent
    return None


def collect_valid_content_paths() -> set[str]:
    valid = {""}
    for md in CONTENT.rglob("*.md"):
        rel = md.relative_to(CONTENT).as_posix()
        if rel == "_index.md":
            valid.add("")
        elif rel.endswith("/_index.md"):
            valid.add(rel[: -len("/_index.md")])
        elif rel.endswith("/index.md"):
            valid.add(rel[: -len("/index.md")])
        else:
            valid.add(rel[: -len(".md")])
        fm = parse_front_matter(md)
        custom_url = fm.get("url")
        if isinstance(custom_url, str) and custom_url.strip():
            valid.add(custom_url.strip().strip("/"))
    return valid


def extract_toml_links(path: Path, keys: tuple[str, ...]) -> list[str]:
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    if tomllib is not None:
        data = tomllib.loads(text)
        found = []

        def walk(node):
            if isinstance(node, dict):
                for k, v in node.items():
                    if k in keys and isinstance(v, str) and v.strip():
                        found.append(v.strip())
                    else:
                        walk(v)
            elif isinstance(node, list):
                for item in node:
                    walk(item)

        walk(data)
        return found

    found = []
    key_pattern = "|".join(re.escape(k) for k in keys)
    for m in re.finditer(rf'\b(?:{key_pattern})\s*=\s*"([^"]+)"', text):
        found.append(m.group(1).strip())
    return found


def audit_config_and_data_links(valid_paths: set[str]) -> list[tuple[str, str]]:
    targets = [
        (ROOT / "data/event-types.toml", ("section",)),
        (ROOT / "data/nav_sidebars.toml", ("path",)),
        (ROOT / "data/homepage.toml", ("cta_link", "url", "link")),
        (ROOT / "data/supporters.toml", ("page_path",)),
        (ROOT / "data/recurring_events.toml", ("details_page_link",)),
        (ROOT / "config/_default/menus.en.toml", ("url",)),
    ]
    taxonomy_prefixes = ("tags/", "categories/", "authors/")
    broken = []
    for file_path, keys in targets:
        for raw_link in extract_toml_links(file_path, keys):
            if raw_link.startswith(("http://", "https://", "mailto:", "tel:", "#")):
                continue
            path_only = raw_link.split("#", 1)[0].strip("/")
            if path_only in valid_paths:
                continue
            if any(path_only.startswith(p) for p in taxonomy_prefixes):
                continue
            broken.append((file_path.relative_to(ROOT).as_posix(), raw_link))
    return broken


def audit_software_category_landings() -> list[str]:
    taxonomy_file = ROOT / "data/taxonomies/software-categories.json"
    if not taxonomy_file.exists():
        return []
    categories = json.loads(taxonomy_file.read_text(encoding="utf-8"))
    software_dir = CONTENT / "neuromorphic-computing/software"
    errors = []
    for cat_key, meta in categories.items():
        landing_path = meta.get("landing_path")
        if not landing_path:
            errors.append(f"software-categories.json missing landing_path for {cat_key!r}")
            continue
        landing_index = software_dir / landing_path / "_index.md"
        if not landing_index.exists():
            errors.append(f"missing landing page {landing_index.relative_to(ROOT).as_posix()} for {cat_key!r}")
            continue
        fm = parse_front_matter(landing_index)
        if fm.get("category_id") != cat_key:
            errors.append(
                f"{landing_index.relative_to(ROOT).as_posix()} has category_id={fm.get('category_id')!r}, expected {cat_key!r}"
            )
    return errors


def audit_params_links() -> list[str]:
    params_file = ROOT / "config/_default/params.toml"
    if not params_file.exists():
        return ["missing config/_default/params.toml"]
    text = params_file.read_text(encoding="utf-8")
    links_dict = {}
    if tomllib is not None:
        links_dict = tomllib.loads(text).get("links", {})
    else:
        for k in REQUIRED_SITE_LINKS:
            if re.search(rf'^\s*{re.escape(k)}\s*=\s*"[^"]+"', text, re.MULTILINE):
                links_dict[k] = "present"
    return [k for k in REQUIRED_SITE_LINKS if not str(links_dict.get(k, "")).strip()]


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit Hugo content front matter, config/data links, contributor refs, taxonomy, and cross-reference tags.")
    parser.add_argument("--strict", action="store_true", help="Exit with status 1 if legacy/deprecated fields, missing event types, taxonomy errors, missing site links, broken tags, or broken internal data/menu paths are found.")
    args = parser.parse_args()

    contributors_dir = CONTENT / "contributors"
    slugs = set()
    title_to_slug = {}
    for idx in sorted(contributors_dir.glob("*/index.md")):
        slug = idx.parent.name
        slugs.add(slug)
        fm = parse_front_matter(idx)
        title = str(fm.get("title", "")).strip()
        if title:
            title_to_slug[title.lower()] = slug

    software_slugs = {p.parent.name for p in (CONTENT / "neuromorphic-computing/software").glob("*/index.md")}
    hardware_slugs = {p.parent.name for p in (CONTENT / "neuromorphic-computing/hardware").glob("*/index.md")}
    initiative_dir = CONTENT / "neuromorphic-computing/initiatives"
    initiative_slugs = {p.stem for p in initiative_dir.glob("*.md") if p.name != "_index.md"} | {
        p.parent.name for p in initiative_dir.glob("*/index.md")
    }

    sw_cats_file = ROOT / "data/taxonomies/software-categories.json"
    hw_cats_file = ROOT / "data/taxonomies/hardware-categories.json"
    valid_sw_cats = set(json.loads(sw_cats_file.read_text(encoding="utf-8")).keys()) if sw_cats_file.exists() else set()
    valid_hw_cats = set(json.loads(hw_cats_file.read_text(encoding="utf-8")).keys()) if hw_cats_file.exists() else set()

    legacy_events = []
    upcoming_flag_events = []
    events_missing_type = []
    deprecated_params = []
    name_refs = []
    unknown_people = []
    broken_tags = []
    taxonomy_errors = []
    index_cache: dict[Path, dict] = {}

    for md in sorted(CONTENT.rglob("*.md")):
        rel = md.relative_to(ROOT).as_posix()
        fm = parse_front_matter(md)
        if not fm:
            continue

        if "date-end" in fm:
            deprecated_params.append((rel, "date-end (use date_end)"))
        if fm.get("layout") == "community_projects":
            deprecated_params.append((rel, "layout: community_projects (use community-projects)"))

        expected_event_type = None
        if rel.startswith("content/workshops/") and md.name != "_index.md":
            expected_event_type = "workshops"
        elif rel.startswith("content/neuromorphic-computing/student-talks/") and md.name != "_index.md":
            expected_event_type = "student-talks"
        elif rel.startswith("content/neuromorphic-computing/hacking-hours/") and md.name != "_index.md":
            expected_event_type = "hacking-hours"

        effective_type = fm.get("type") or get_cascaded_type(md, index_cache)
        if expected_event_type is not None:
            if "start_time" in fm and "start_datetime" not in fm:
                legacy_events.append(rel)
            if "upcoming" in fm:
                upcoming_flag_events.append((rel, fm.get("upcoming")))
            if effective_type != expected_event_type:
                events_missing_type.append((rel, effective_type, expected_event_type))

        if md.name != "_index.md":
            cat = fm.get("category")
            if effective_type == "neuromorphic-software" and valid_sw_cats:
                if not cat:
                    taxonomy_errors.append((rel, "missing category for neuromorphic-software"))
                elif cat not in valid_sw_cats:
                    taxonomy_errors.append((rel, f"invalid software category {cat!r}"))
            elif effective_type == "neuromorphic-hardware" and valid_hw_cats:
                if not cat:
                    taxonomy_errors.append((rel, "missing category for neuromorphic-hardware"))
                elif cat not in valid_hw_cats:
                    taxonomy_errors.append((rel, f"invalid hardware category {cat!r}"))

        for field in ("author", "maintainer", "maintainers", "program_lead"):
            val = fm.get(field)
            if not val:
                continue
            vals = val if isinstance(val, list) else [val]
            for person in vals:
                if not isinstance(person, str):
                    continue
                p_clean = person.strip()
                if p_clean in slugs:
                    continue
                if p_clean.lower() in title_to_slug:
                    name_refs.append((rel, field, p_clean, title_to_slug[p_clean.lower()]))
                else:
                    unknown_people.append((rel, field, p_clean))

        credits = fm.get("production_credits")
        if isinstance(credits, list):
            for entry in credits:
                if isinstance(entry, dict) and entry.get("name"):
                    p_clean = str(entry["name"]).strip()
                    if p_clean not in slugs:
                        if p_clean.lower() in title_to_slug:
                            name_refs.append((rel, "production_credits", p_clean, title_to_slug[p_clean.lower()]))
                        else:
                            unknown_people.append((rel, "production_credits", p_clean))

        for tag_field, valid_set in (
            ("software_tags", software_slugs),
            ("hardware_tags", hardware_slugs),
            ("initiative_tags", initiative_slugs),
        ):
            tags = fm.get(tag_field)
            if isinstance(tags, list):
                for t in tags:
                    if t not in valid_set:
                        broken_tags.append((rel, tag_field, t))

    valid_paths = collect_valid_content_paths()
    broken_data_links = audit_config_and_data_links(valid_paths)
    software_landing_errors = audit_software_category_landings()
    missing_site_links = audit_params_links()

    print(f"Contributors indexed: {len(slugs)}")
    print(f"Events missing start_datetime (legacy start_time): {len(legacy_events)}")
    for e in legacy_events[:10]:
        print(f"  - {e}")
    print(f"Events with obsolete 'upcoming' param: {len(upcoming_flag_events)}")
    for e, v in upcoming_flag_events[:10]:
        print(f"  - {e}: upcoming={v}")
    print(f"Events with missing/mismatched 'type' param: {len(events_missing_type)}")
    for rel, actual, expected in events_missing_type[:10]:
        print(f"  - {rel}: type={actual!r}, expected={expected!r}")
    print(f"Deprecated front-matter params: {len(deprecated_params)}")
    for rel, msg in deprecated_params:
        print(f"  - {rel}: {msg}")
    print(f"Taxonomy category errors: {len(taxonomy_errors)}")
    for rel, msg in taxonomy_errors[:10]:
        print(f"  - {rel}: {msg}")
    print(f"Person refs using display name instead of slug: {len(name_refs)}")
    print(f"Person refs not matching any contributor: {len(unknown_people)}")
    print(f"Broken cross-reference tags: {len(broken_tags)}")
    for rel, field, tag in broken_tags:
        print(f"  - {rel} [{field}]: {tag!r}")
    print(f"Broken internal links in data/menus: {len(broken_data_links)}")
    for src, target in broken_data_links:
        print(f"  - {src}: {target!r}")
    print(f"Software category landing errors: {len(software_landing_errors)}")
    for err in software_landing_errors:
        print(f"  - {err}")
    print(f"Missing required [params.links] keys: {len(missing_site_links)}")
    for k in missing_site_links:
        print(f"  - {k}")

    if args.strict and (
        legacy_events
        or upcoming_flag_events
        or events_missing_type
        or deprecated_params
        or taxonomy_errors
        or broken_tags
        or broken_data_links
        or software_landing_errors
        or missing_site_links
    ):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
