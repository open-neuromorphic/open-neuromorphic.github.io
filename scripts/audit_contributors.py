#!/usr/bin/env python3
import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(".")
CONTENT = ROOT / "content"
CONTRIBUTORS_DIR = CONTENT / "contributors"
USED_ICONS = ROOT / "data" / "used_icons.yml"
GOVERNANCE_TOML = ROOT / "data" / "governance.toml"
TOWN_HALLS_TOML = ROOT / "data" / "town_halls.toml"

FA_MODIFIERS = {
    "fa", "fa-fw", "fa-lg", "fa-sm", "fa-xs", "fa-2xs", "fa-xl", "fa-2xl",
    "fa-spin", "fa-pulse", "fa-beat", "fa-bounce", "fa-fade", "fa-shake",
    "fa-inverse", "fa-border", "fa-pull-left", "fa-pull-right",
}
PLACEHOLDER_PATTERNS = re.compile(r"#\s*(?:Placeholder|To be replaced|Photo needed|No image|assumed from name)", re.IGNORECASE)


def parse_fa_icon(raw: str):
    style = "solid"
    fa_name = ""
    fallback = ""
    for part in str(raw or "").strip().split():
        if part in ("fas", "fa-solid", "solid"):
            style = "solid"
        elif part in ("far", "fa-regular", "regular"):
            style = "regular"
        elif part in ("fab", "fa-brands", "brands"):
            style = "brands"
        elif part in FA_MODIFIERS or re.match(r"^fa-([1-9]0?x|rotate-|flip-)", part):
            continue
        elif not fa_name and part.startswith("fa-"):
            fa_name = part[3:]
        elif not fallback:
            fallback = part
    return style, (fa_name or fallback)


def load_registered_icons():
    icons = set()
    if not USED_ICONS.exists():
        return icons
    for line in USED_ICONS.read_text(encoding="utf-8").splitlines():
        m = re.search(r"style\s*:\s*([a-z]+)\s*,\s*name\s*:\s*([a-z0-9-]+)", line)
        if m:
            icons.add(f"{m.group(1)}:{m.group(2)}")
    return icons


def split_front_matter(text: str):
    nl = "\r\n" if "\r\n" in text else "\n"
    if not text.startswith("---" + nl):
        return "", ""
    end = text.find(nl + "---" + nl, 4)
    if end == -1:
        end = text.find(nl + "---", 4)
        if end == -1:
            return "", text
        return text[4:end], ""
    return text[4:end], text[end + len(nl + "---" + nl):]


def parse_simple_yaml(fm_raw: str):
    data = {}
    lines = fm_raw.splitlines()
    cur_key = None
    cur_obj = None
    for ln in lines:
        if not ln.strip() or ln.lstrip().startswith("#"):
            continue
        top = re.match(r"^([A-Za-z0-9_-]+)\s*:(.*)$", ln)
        if top:
            cur_obj = None
            k, rest = top.group(1), top.group(2).split("#", 1)[0].strip()
            cur_key = k
            if rest.startswith("[") and rest.endswith("]"):
                inner = rest[1:-1].strip()
                data[k] = [x.strip().strip("'\"") for x in inner.split(",") if x.strip()] if inner else []
                cur_key = None
            elif rest:
                data[k] = rest.strip("'\"")
                cur_key = None
            else:
                data[k] = []
            continue
        if cur_key and ln.lstrip().startswith("- "):
            item_raw = ln.lstrip()[2:].split("#", 1)[0].strip()
            kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", item_raw)
            if kv:
                cur_obj = {kv.group(1): kv.group(2).strip("'\"")}
                if isinstance(data[cur_key], list):
                    data[cur_key].append(cur_obj)
            elif isinstance(data[cur_key], list):
                cur_obj = None
                data[cur_key].append(item_raw.strip("'\""))
        elif cur_key and cur_obj is not None:
            kv = re.match(r"^\s+([A-Za-z0-9_-]+)\s*:\s*(.*)$", ln)
            if kv:
                cur_obj[kv.group(1)] = kv.group(2).split("#", 1)[0].strip().strip("'\"")
    return data


def parse_date(val):
    if not val:
        return None
    s = str(val).strip()[:10]
    try:
        return dt.date.fromisoformat(s)
    except ValueError:
        return None


def load_toml_people(toml_path: Path):
    refs = []
    if not toml_path.exists():
        return refs
    raw = toml_path.read_text(encoding="utf-8")
    try:
        import tomllib
        parsed = tomllib.loads(raw)
        for sec in ("core_leadership_team", "voting_members", "founders"):
            for item in parsed.get(sec, []):
                r = item.get("slug") or item.get("name")
                if r:
                    refs.append(str(r))
        for term in parsed.get("past_leadership_terms", []):
            for item in term.get("officers", []):
                r = item.get("slug") or item.get("name")
                if r:
                    refs.append(str(r))
        for ev in parsed.get("past_events", []):
            for p in ev.get("participants", []):
                refs.append(str(p))
    except ImportError:
        for m in re.finditer(r'^(?:slug|name)\s*=\s*"([^"]+)"', raw, re.MULTILINE):
            refs.append(m.group(1))
    return refs


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit contributor profile freshness, completeness, images, and cross-site associations.")
    parser.add_argument("--stale-days", type=int, default=365, help="Flag lastmod older than N days (default: 365).")
    parser.add_argument("--json", action="store_true", help="Emit structured JSON report.")
    parser.add_argument("--strict", action="store_true", help="Exit 1 on missing image files, unregistered social icons, or placeholder comments.")
    args = parser.parse_args()

    today = dt.date.today()
    registered_icons = load_registered_icons()
    profiles = {}
    title_to_slug = {}

    for idx_path in sorted(CONTRIBUTORS_DIR.glob("*/index.md")):
        slug = idx_path.parent.name
        raw_text = idx_path.read_text(encoding="utf-8")
        fm_raw, body = split_front_matter(raw_text)
        fm = parse_simple_yaml(fm_raw)
        title = str(fm.get("title") or slug).strip()
        profiles[slug] = {
            "path": idx_path.relative_to(ROOT).as_posix(),
            "slug": slug,
            "title": title,
            "fm": fm,
            "fm_raw": fm_raw,
            "body": body.strip(),
            "dir": idx_path.parent,
        }
        title_to_slug[title.lower()] = slug

    activity_dates = {slug: [] for slug in profiles}
    activity_counts = {slug: 0 for slug in profiles}
    unprofiled = {}

    def record_ref(raw_ref: str, page_date):
        key = str(raw_ref or "").strip()
        if not key:
            return
        slug = key if key in profiles else title_to_slug.get(key.lower())
        if slug:
            activity_counts[slug] += 1
            if page_date:
                activity_dates[slug].append(page_date)
        else:
            unprofiled[key] = unprofiled.get(key, 0) + 1

    for md_path in sorted(CONTENT.rglob("*.md")):
        if md_path.parent.parent == CONTRIBUTORS_DIR:
            continue
        fm_raw, _ = split_front_matter(md_path.read_text(encoding="utf-8"))
        if not fm_raw:
            continue
        fm = parse_simple_yaml(fm_raw)
        if str(fm.get("draft", "")).lower() == "true":
            continue
        pdate = parse_date(fm.get("date"))
        for field in ("author", "maintainer", "maintainers", "program_lead"):
            val = fm.get(field)
            vals = val if isinstance(val, list) else ([val] if val else [])
            for item in vals:
                if isinstance(item, str):
                    record_ref(item, pdate)
        for cred in fm.get("production_credits", []) if isinstance(fm.get("production_credits"), list) else []:
            if isinstance(cred, dict) and cred.get("name"):
                record_ref(cred["name"], pdate)
        for contrib in fm.get("contributors", []) if isinstance(fm.get("contributors"), list) else []:
            if isinstance(contrib, dict):
                ref = contrib.get("slug") or contrib.get("name")
                if ref:
                    record_ref(ref, pdate)

    for ref in load_toml_people(GOVERNANCE_TOML) + load_toml_people(TOWN_HALLS_TOML):
        record_ref(ref, None)

    issues = []
    stats = {
        "total_profiles": len(profiles),
        "missing_role_or_affiliation": 0,
        "missing_bio_summary": 0,
        "missing_expertise": 0,
        "stale_or_missing_lastmod": 0,
        "missing_image_on_disk": 0,
        "empty_image": 0,
        "placeholder_comments": 0,
        "unregistered_social_icons": 0,
    }
    strict_failures = 0

    for slug, info in profiles.items():
        fm = info["fm"]
        if str(fm.get("draft", "")).lower() == "true":
            continue
        p_issues = []
        if not fm.get("role") or not fm.get("affiliation"):
            stats["missing_role_or_affiliation"] += 1
            p_issues.append("missing role/affiliation")
        if not fm.get("bio_summary"):
            stats["missing_bio_summary"] += 1
            p_issues.append("missing bio_summary")
        if not fm.get("expertise"):
            stats["missing_expertise"] += 1
            p_issues.append("missing expertise")

        lastmod = parse_date(fm.get("lastmod"))
        latest_act = max(activity_dates[slug]) if activity_dates[slug] else None
        if not lastmod:
            stats["stale_or_missing_lastmod"] += 1
            p_issues.append("missing lastmod")
        elif (today - lastmod).days > args.stale_days or (latest_act and latest_act > lastmod):
            stats["stale_or_missing_lastmod"] += 1
            p_issues.append(f"stale lastmod ({lastmod}, latest_activity={latest_act})")

        img = str(fm.get("image") or "").strip()
        if not img:
            stats["empty_image"] += 1
            p_issues.append("empty image")
        elif not img.startswith(("http://", "https://")) and not (info["dir"] / img).exists():
            stats["missing_image_on_disk"] += 1
            strict_failures += 1
            p_issues.append(f"missing image file: {img}")

        if PLACEHOLDER_PATTERNS.search(info["fm_raw"]):
            stats["placeholder_comments"] += 1
            strict_failures += 1
            p_issues.append("contains placeholder YAML comment")

        seen_links = set()
        for soc in fm.get("social", []) if isinstance(fm.get("social"), list) else []:
            if not isinstance(soc, dict):
                continue
            link = str(soc.get("link") or "").strip()
            if link:
                if link in seen_links:
                    p_issues.append(f"duplicate social URL: {link}")
                seen_links.add(link)
            icon = soc.get("icon")
            if icon and registered_icons:
                style, name = parse_fa_icon(icon)
                if name and f"{style}:{name}" not in registered_icons:
                    stats["unregistered_social_icons"] += 1
                    strict_failures += 1
                    p_issues.append(f"unregistered social icon: {style}:{name}")

        if p_issues:
            issues.append({
                "slug": slug,
                "path": info["path"],
                "activity_count": activity_counts[slug],
                "latest_activity": str(latest_act) if latest_act else None,
                "issues": p_issues,
            })

    top_unprofiled = sorted(unprofiled.items(), key=lambda kv: (-kv[1], kv[0].lower()))
    report = {
        "stats": stats,
        "profiles_needing_attention": issues,
        "unprofiled_contributors": [{"name": k, "count": v} for k, v in top_unprofiled],
    }

    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"Contributor Audit ({stats['total_profiles']} profiles)")
        for k, v in stats.items():
            if k != "total_profiles":
                print(f"  - {k}: {v}")
        print(f"\nProfiles needing review ({len(issues)}):")
        for row in issues[:25]:
            print(f"  - {row['slug']} ({row['activity_count']} refs): {', '.join(row['issues'])}")
        if len(issues) > 25:
            print(f"  ... and {len(issues) - 25} more (pass --json for full output)")
        if top_unprofiled:
            print(f"\nUnprofiled references ({len(top_unprofiled)}):")
            for name, cnt in top_unprofiled[:15]:
                print(f"  - {name}: {cnt} ref(s)")

    return 1 if (args.strict and strict_failures > 0) else 0


if __name__ == "__main__":
    sys.exit(main())
