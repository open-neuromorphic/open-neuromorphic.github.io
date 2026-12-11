import argparse
from datetime import datetime
from pathlib import Path
import re
import sys
from zoneinfo import ZoneInfo

try:
    import yaml
except ImportError:
    yaml = None

ROOT = Path(".")
CONTENT = ROOT / "content"

TZ_MAP = {
    "CET": "Europe/Berlin",
    "CEST": "Europe/Berlin",
    "EST": "America/New_York",
    "EDT": "America/New_York",
    "PST": "America/Los_Angeles",
    "PDT": "America/Los_Angeles",
    "UTC": "UTC",
}


def load_title_to_slug() -> dict[str, str]:
    mapping: dict[str, str] = {}
    for idx in sorted((CONTENT / "contributors").glob("*/index.md")):
        slug = idx.parent.name
        text = idx.read_text(encoding="utf-8")
        if not text.startswith("---"):
            continue
        raw = text.split("---", 2)[1]
        title = ""
        if yaml is not None:
            fm = yaml.safe_load(raw) or {}
            title = str(fm.get("title", "")).strip()
        else:
            m = re.search(r'^title:\s*["\']?(.+?)["\']?\s*$', raw, re.MULTILINE)
            if m:
                title = m.group(1).strip()
        if title:
            mapping[title.lower()] = slug
    return mapping


def parse_scalar(val: str) -> str:
    val = val.split("#", 1)[0].strip()
    if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
        return val[1:-1].strip()
    return val


def migrate_file(path: Path, title_to_slug: dict[str, str], migrate_slugs: bool, apply: bool) -> list[str]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        return []
    parts = text.split("---", 2)
    if len(parts) < 3:
        return []

    fm_lines = parts[1].splitlines(keepends=True)
    rel = path.relative_to(ROOT).as_posix()
    is_event = (
        rel.startswith("content/workshops/")
        or rel.startswith("content/neuromorphic-computing/student-talks/")
        or rel.startswith("content/neuromorphic-computing/hacking-hours/")
    ) and path.name != "_index.md"

    changes: list[str] = []

    if is_event:
        fm_dict = {}
        if yaml is not None:
            fm_dict = yaml.safe_load(parts[1]) or {}
        else:
            for ln in fm_lines:
                if ":" in ln and not ln.lstrip().startswith("#"):
                    k, v = ln.split(":", 1)
                    fm_dict[k.strip()] = parse_scalar(v)

        if "start_time" in fm_dict and "start_datetime" not in fm_dict:
            date_val = str(fm_dict.get("date", ""))[:10]
            start_t = str(fm_dict.get("start_time", "")).strip()
            end_t = str(fm_dict.get("end_time", start_t)).strip() or start_t
            tz_label = str(fm_dict.get("time_zone", "UTC")).strip() or "UTC"
            tz_name = TZ_MAP.get(tz_label, "UTC")
            if re.match(r"^\d{4}-\d{2}-\d{2}$", date_val) and re.match(r"^\d{1,2}:\d{2}$", start_t):
                hh, mm = [int(x) for x in start_t.split(":")]
                eh, em = [int(x) for x in end_t.split(":")] if re.match(r"^\d{1,2}:\d{2}$", end_t) else (hh, mm)
                y, m, d = [int(x) for x in date_val.split("-")]
                tz = ZoneInfo(tz_name)
                s_iso = datetime(y, m, d, hh, mm, tzinfo=tz).isoformat()
                e_iso = datetime(y, m, d, eh, em, tzinfo=tz).isoformat()
                new_lines = []
                inserted = False
                for ln in fm_lines:
                    if re.match(r"^start_time\s*:", ln):
                        new_lines.append(f'start_datetime: "{s_iso}"\n')
                        new_lines.append(f'end_datetime: "{e_iso}"\n')
                        inserted = True
                    elif re.match(r"^end_time\s*:", ln):
                        continue
                    else:
                        new_lines.append(ln)
                if inserted:
                    fm_lines = new_lines
                    changes.append(f"converted start_time/end_time -> {s_iso} .. {e_iso}")

        filtered = []
        for ln in fm_lines:
            if re.match(r"^upcoming\s*:", ln):
                changes.append("removed obsolete 'upcoming'")
                continue
            filtered.append(ln)
        fm_lines = filtered

    if migrate_slugs:
        person_top_keys = {"author", "maintainer", "maintainers", "program_lead"}
        person_nested_blocks = {"production_credits", "active_contributors"}
        current_top_key = ""
        in_names_list = False
        new_lines = []

        for ln in fm_lines:
            stripped = ln.strip()
            if stripped == "" or stripped.startswith("#"):
                new_lines.append(ln)
                continue

            top_match = re.match(r"^([A-Za-z0-9_-]+)\s*:(.*)$", ln)
            if top_match and not ln.startswith(" "):
                current_top_key = top_match.group(1)
                rest = top_match.group(2)
                in_names_list = False
                if current_top_key in person_top_keys and rest.strip() and not rest.strip().startswith("["):
                    val = parse_scalar(rest)
                    slug = title_to_slug.get(val.lower())
                    if slug and slug != val:
                        ln = f'{current_top_key}: "{slug}"\n'
                        changes.append(f"{current_top_key}: {val!r} -> {slug!r}")
                new_lines.append(ln)
                continue

            if current_top_key in person_top_keys:
                m_item = re.match(r"^(\s*-\s*)(.+)$", ln)
                if m_item:
                    prefix, raw_val = m_item.groups()
                    val = parse_scalar(raw_val)
                    slug = title_to_slug.get(val.lower())
                    if slug and slug != val:
                        ln = f'{prefix}"{slug}"\n'
                        changes.append(f"{current_top_key}: {val!r} -> {slug!r}")
            elif current_top_key in person_nested_blocks:
                if re.match(r"^\s+names\s*:\s*$", ln):
                    in_names_list = True
                elif re.match(r"^\s+[A-Za-z0-9_-]+\s*:", ln):
                    in_names_list = False

                m_name = re.match(r"^(\s*(?:-\s+)?name\s*:\s*)(.+)$", ln)
                if m_name:
                    prefix, raw_val = m_name.groups()
                    val = parse_scalar(raw_val)
                    slug = title_to_slug.get(val.lower())
                    if slug and slug != val:
                        ln = f'{prefix}"{slug}"\n'
                        changes.append(f"{current_top_key}.name: {val!r} -> {slug!r}")
                elif in_names_list:
                    m_item = re.match(r"^(\s*-\s*)(.+)$", ln)
                    if m_item:
                        prefix, raw_val = m_item.groups()
                        val = parse_scalar(raw_val)
                        slug = title_to_slug.get(val.lower())
                        if slug and slug != val:
                            ln = f'{prefix}"{slug}"\n'
                            changes.append(f"{current_top_key}.names: {val!r} -> {slug!r}")

            new_lines.append(ln)

        fm_lines = new_lines

    if changes and apply:
        new_text = "---" + "".join(fm_lines) + "---" + parts[2]
        path.write_text(new_text, encoding="utf-8")

    return changes


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate legacy event times, obsolete upcoming flags, and matched contributor slugs.")
    parser.add_argument("--apply", action="store_true", help="Write changes to disk (default is dry-run).")
    parser.add_argument("--skip-slugs", action="store_true", help="Skip converting matched contributor names to slugs.")
    args = parser.parse_args()

    title_to_slug = load_title_to_slug()
    total_files = 0
    total_changes = 0

    for md in sorted(CONTENT.rglob("*.md")):
        changes = migrate_file(md, title_to_slug, migrate_slugs=not args.skip_slugs, apply=args.apply)
        if changes:
            total_files += 1
            total_changes += len(changes)
            rel = md.relative_to(ROOT).as_posix()
            print(f"{rel}:")
            for c in changes:
                print(f"  - {c}")

    mode = "APPLIED" if args.apply else "DRY-RUN"
    print(f"\n[{mode}] {total_changes} changes across {total_files} files.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
