# Automation Scripts

Build, validation, and content tooling for Open Neuromorphic.

## Validation & Auditing

- **`validateContent.js`**: Audits content front matter, software/hardware directory hierarchy, contributor slugs and social icon registrations, cross-reference tags, TOML/menu links, `data/theme.json` tokens, `data/used_icons.yml` registrations, partial `INPUT CONTRACT` headers, and SCSS partial collisions (`npm run validate` / `node scripts/validateContent.js --strict`).
- **`normalize_content.py`**: Deterministic front-matter normalizer (dry-run by default; pass `--apply` to write contributor slug migrations, `date_end` keys, and section cascades).
- **`audit_contributors.py`**: Audits contributor profile completeness (`role`, `affiliation`, `bio_summary`, `expertise`, `lastmod`), bio freshness relative to latest activity, missing image files, placeholder YAML comments, social link hygiene, and unprofiled frequent speakers/maintainers (`python3 scripts/audit_contributors.py [--json] [--stale-days 365] [--strict]`).

## Data & Asset Pipelines

- **`collectOgData.js`** + **`generateOgImages.js`**: Crawls `content/` and uses Puppeteer to render cached Open Graph (`16x9`, `4x3`, `1x1`, and event `portrait`) JPG assets (`npm run og-images`). Event thumbnails automatically include `Host` / `Co-Host` entries from `production_credits` after the guest speaker(s).
- **`fetchGithubStars.js`**: Updates `data/github_stars.json` from software `source_code` URLs (`npm run fetch-stars`).
- **`updateMissionBoard.js`**: Fetches open issues for projects in `data/community_projects.toml` into `data/fetched_issues.json` (`npm run update-mission-board`).
- **`lib/utils.js`**: Shared filesystem, GitHub API, front-matter, section-cascade, and contributor-index helpers.
