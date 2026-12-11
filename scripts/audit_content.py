import argparse
from pathlib import Path
import re
import sys

try:
    import yaml
except ImportError:
    yaml = None

ROOT = Path(".")
CONTENT = ROOT / "content"


def parse_front_matter(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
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
    for line in raw.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if re.match(r"^[A-Za-z0-9_-]+\s*:", line):
            k, v = line.split(":", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if v == "":
                data[k] = []
                current_key = k
            elif v.startswith("[") and v.endswith("]"):
                items = [i.strip().strip('"').strip("'") for i in v[1:-1].split(",") if i.strip()]
                data[k] = items
                current_key = None
            else:
                data[k] = v
                current_key = None
        elif current_key and line.lstrip().startswith("- "):
            item = line.lstrip()[2:].strip().strip('"').strip("'")
            if isinstance(data[current_key], list):
                data[current_key].append(item)
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit Hugo content front matter for legacy fields, contributor refs, and broken cross-reference tags.")
    parser.add_argument("--strict", action="store_true", help="Exit with status 1 if legacy start_time, obsolete upcoming flags, or broken tags are found.")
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
    initiative_slugs = {p.stem for p in (CONTENT / "neuromorphic-computing/initiatives").glob("*.md") if p.name != "_index.md"}

    legacy_events = []
    upcoming_flag_events = []
    name_refs = []
    unknown_people = []
    broken_tags = []

    for md in sorted(CONTENT.rglob("*.md")):
        rel = md.relative_to(ROOT).as_posix()
        fm = parse_front_matter(md)
        if not fm:
            continue

        is_event = (
            rel.startswith("content/workshops/")
            or rel.startswith("content/neuromorphic-computing/student-talks/")
            or rel.startswith("content/neuromorphic-computing/hacking-hours/")
        ) and md.name != "_index.md"

        if is_event:
            if "start_time" in fm and "start_datetime" not in fm:
                legacy_events.append(rel)
            if "upcoming" in fm:
                upcoming_flag_events.append((rel, fm.get("upcoming")))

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

    print(f"Contributors indexed: {len(slugs)}")
    print(f"Events missing start_datetime (legacy start_time): {len(legacy_events)}")
    for e in legacy_events[:10]:
        print(f"  - {e}")
    print(f"Events with obsolete 'upcoming' param: {len(upcoming_flag_events)}")
    for e, v in upcoming_flag_events[:10]:
        print(f"  - {e}: upcoming={v}")
    print(f"Person refs using display name instead of slug: {len(name_refs)}")
    print(f"Person refs not matching any contributor: {len(unknown_people)}")
    print(f"Broken cross-reference tags: {len(broken_tags)}")
    for rel, field, tag in broken_tags:
        print(f"  - {rel} [{field}]: {tag!r}")

    if args.strict and (legacy_events or upcoming_flag_events or broken_tags):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
