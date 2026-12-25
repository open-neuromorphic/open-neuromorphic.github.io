# AGENTS.md — Open Neuromorphic Website

Canonical instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot, Antigravity)
and `generate_context.py`. See `ARCHITECTURE.md` for detailed subsystem documentation.

## Stack

<!-- AGENTS:STACK:START -->
STACK: Hugo (Standard v0.173.1+, v0.146+ layout structure: `layouts/_partials`,
`layouts/_shortcodes`, `layouts/_markup`, `layouts/_build`, root `layouts/`) + TailwindCSS v3
+ pure PostCSS CSS (`assets/css/` + `tailwindcss/nesting` + `resources.ExecuteAsTemplate` tokens)
+ `js.Build` ES modules (`assets/js/`) + `css.ChromaStyles` + native `transform.ToMath`
+ native Hugo `SearchClient` (`/_search/`). Templates: Go HTML. Content: Markdown+YAML front
matter (contributor slugs + ISO 8601 `start_datetime`/`end_datetime` + `org_slug`). Data:
TOML/JSON. Automation: Node.js 22+ + Python 3.
<!-- AGENTS:STACK:END -->

## Non-Negotiable Invariants

<!-- AGENTS:INVARIANTS:START -->
- Use `hugo.Data` (never deprecated `site.Data` / `.Site.Data`).
- Internal links: `{{ with site.GetPage "path" }}{{ .RelPermalink }}{{ end }}` or `helpers/resolve-link.html` (never `relLangURL`).
- Pure CSS only in `assets/css/` (`@layer base` / `@layer components`); never create `assets/scss/` or use Sass syntax (`@mixin`, `@include`, `unquote()`, `css.Sass`, `resources.ToCSS`).
- Business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) using `newScratch`, max 1 `return` per partial, and a strict `INPUT CONTRACT` header (`snake_case` keys, `ctx` for `Page`, plus `OUTPUT:` when returning) on every `layouts/_partials/` file.
- Register all Font Awesome SVG icons in `data/used_icons.yml` (`npm run validate` enforces this across layouts, data, menus, and contributor social profiles).
- Reference contributors by folder slug (`content/contributors/<slug>/`), canonical organizations by `org_slug` (`data/organizations.toml`), and dated events with ISO 8601 `start_datetime`/`end_datetime`.
- No decorative comment blocks (`// ---`, `/* ---`, or `{{/* ---`).
<!-- AGENTS:INVARIANTS:END -->

## Repository Map

| Area | Path | Notes |
| :--- | :--- | :--- |
| Hugo config | `config/_default/` | `hugo.toml` (`disableKinds = ["taxonomy", "term"]`, `[search]`, `[related]`, `[[permalinks]]`, `[[cascade]]`), `params.toml` (`[params.links]`), `menus.en.toml` (`pageRef`), `module.toml`. |
| Schema & data | `data/` | `schema.toml` (SSOT enums/cascades/deprecated keys), `organizations.toml`, `governance.toml`, `event-types.toml`, `theme.json`, `used_icons.yml`, `supporters.toml`, `community_projects.toml`, `nav_sidebars.toml`, `redirects.toml`. |
| Styles | `assets/css/` | `main.css`, `tokens.css` (templated from `data/theme.json`), `fonts.css`, `base.css`, `components.css`, `buttons.css`, `navigation.css`, `cards.css`, `features.css`, `typography.css`, `lightbox.css`. Concatenated in `layouts/_partials/essentials/style.html`. |
| Browser JS | `assets/js/` | ES modules bundled via `js.Build`: `main.js` (global), `ui-core.js` (shared modal/focus helpers), plus page-scoped scripts via `helpers/page-script.html`. |
| Templates | `layouts/` | `_partials/`, `_shortcodes/`, `_markup/`, `_build/search-meta.html`, `baseof.html`, `home.KnowledgeGraph.json`, `home.LLMsTxt.txt`. |
| Automation | `scripts/` | Node.js CLIs (`validateContent.js`, `normalizeContent.js`, `buildSiteGraph.js`, `auditContributors.js`, OG/GitHub pipelines) sharing `scripts/lib/utils.js`. |
| Context bundler | `generate_context.py` | Builds AI context bundles (`--preset site|ui|data|meta`, `--spec`). Ingests `AGENTS.md` stack and invariants directly. |

## Dual Graph Boundary

Do not conflate the two `schema_version: 1` JSON graphs:
* **`data/site_graph.json`** (untracked build artifact): Compiled from `content/` + `data/` by `npm run build-graph` (`scripts/buildSiteGraph.js`) and read by Hugo partials (`logic/get-contributor-summaries.html`, `logic/get-initiative-status.html`, `onr/program-lead.html`). Generated automatically by `npm run dev`, `npm run check`, and CI.
* **`public/graph.json`** (public Knowledge Graph): Published at build time by `layouts/home.KnowledgeGraph.json` (canonical `helpers/entity-id.html` IRIs aligned with JSON-LD) alongside `/llms.txt` (`layouts/home.LLMsTxt.txt`).

## Known Architectural Traps

* **`<head>` `.Store` timing:** `essentials/head.html` forces `.WordCount` so Markdown render hooks execute before `<head>` completes. Flags read in `<head>` (`has_math`, `has_chroma` for `chroma-styles.html`) are not visible if set later inside `{{ define "main" }}`.
* **Conditional assets (`layouts/baseof.html`):** Feature JS/CSS loads via `.Store.Get "has_*"` (`has_og_preview`, `has_youtube`, `has_lightbox`, `has_chroma`, `has_copy_code`, `has_calendar`, `has_event_time`, `has_toc`) and `.HasShortcode "chart"`. When reusing components (`youtube-lite.html`, `components/event-time.html`, `components/add-to-calendar.html`), verify the page sets the required `.Store` flag.
* **Tailwind CSS tree-shaking:** `tailwind.config.js` scans `hugo_stats.json`, `layouts/**/*.html`, `assets/js/**/*.js`, and `content/**/*.md`. Keep dynamic/conditional class tokens separated by spaces in templates so Tailwind extracts them reliably.
* **Editorial ownership:** Never infer institutional `org_slug` / `organization` ownership for an individual-maintained software repository unless explicitly declared by the project itself.

## Verification Commands

```bash
npm run check
HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings
npm run verify:build
```
