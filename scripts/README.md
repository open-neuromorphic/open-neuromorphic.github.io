# Automation Scripts

Build, validation, and content tooling for Open Neuromorphic.

## Validation & Auditing

- **`validateContent.js`**: CLI orchestrator delegating to modular validators under `scripts/lib/validators/` (`contentFrontmatter.js`, `softwareLayout.js`, `configAndData.js`, `assetsAndTemplates.js`) to audit front matter, software/hardware directory hierarchy, contributor slugs and social icon registrations, cross-reference tags, TOML/menu links, `data/theme.json` tokens, `data/used_icons.yml` registrations, partial `INPUT CONTRACT` headers, partial contract callers, HTML/JS DOM bindings, redirects/search config paths, and CSS/asset conventions (`npm run validate`; pass `--json` for machine-readable output).
- **`normalizeContent.js`** (with `normalize_content.py` compatibility shim): Deterministic Node.js front-matter normalizer sharing `scripts/lib/utils.js` and `data/event-types.toml` (dry-run by default; pass `--check` in CI or `--apply` / `npm run normalize:apply` to write contributor slug migrations, `date_end` keys, and section cascades).
- **`verifyBuild.js`**: Zero-dependency post-build verifier (`npm run verify:build`) checking `public/` links, assets, JSON-LD, SVG sprites, template leaks, SEO tags, critical CSS classes, `/graph.json` referential integrity, `/llms.txt`, sitemaps, and `/_search/`.
- **`verifyRuntime.js`**: Subpath-aware headless Chrome smoke verifier (`npm run verify:runtime`) that mounts `public/` strictly at the built `baseURL` path and asserts zero console/page/HTTP errors across homepage (including live `SearchClient` query and theme toggle), hardware, software, contributors filtering, lightbox open/close, and a workshop page.
- **`tests/*.test.js`**: Node `node:test` unit suite (`npm test`) covering `graphHelpers.js`, `buildSiteGraph.js`, `normalizeContent.js`, `assetsAndTemplates.js`, and `verifyBuild.js`.
- **`auditContributors.js`** (with `audit_contributors.py` compatibility shim): Audits contributor profile completeness (`role`, `affiliation`, `bio_summary`, `expertise`, `lastmod`), bio freshness relative to latest activity, missing image files, placeholder YAML comments, social link hygiene, and unprofiled frequent speakers/maintainers (`npm run audit-contributors -- [--json] [--stale-days 365] [--strict]`).

## Data & Asset Pipelines

- **`buildSiteGraph.js`** (with `lib/graphHelpers.js`): Compiles the untracked `data/site_graph.json` build artifact (`initiatives`, `stewardship`, and `contributors` summaries/directory/spotlights/timelines/footprints/highlights) from `content/` and `data/` (`npm run build-graph`).
- **`collectOgData.js`** + **`generateOgImages.js`** + **`ensureChrome.js`**: Crawls `content/` into a compact path-indexed `tmp/ogImageData.json` (memoized SHA-256 avatar hashes, zero base64 bloat) and uses a parallel `chrome-headless-shell` pool over an in-memory cached loopback HTTP server with DOM reuse to render cached Open Graph (`16x9`, `4x3`, `1x1`, and event `portrait`) JPG assets (`npm run og-images`; pass `--force` to bypass cache). Event thumbnails automatically include `Host` / `Co-Host` entries from `production_credits` after the guest speaker(s).
- **`fetchGithubStars.js`**: Updates `data/github_stars.json` from software `source_code` and open-hardware `product.repo_url` GitHub URLs (`npm run fetch-stars`).
- **`fetchDiscordStats.js`**: Fetches the live Discord member count from the public invite API into gitignored `data/discord_stats.json` (`npm run fetch-discord-stats`, fail-safe fallback to `config/_default/params.toml`).
- **`updateMissionBoard.js`**: Fetches open issues for projects in `data/community_projects.toml` into `data/fetched_issues.json` (`npm run update-mission-board`).
- **`lib/utils.js`**: Shared filesystem, path normalization, GitHub API, front-matter, section-cascade, timezone (`TZ_IANA_MAP`), event-type (`data/event-types.toml`), person-ref, and contributor-index helpers.
