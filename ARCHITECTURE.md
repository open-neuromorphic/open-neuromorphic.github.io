# Architecture & Contributor Map

## Content Types & Routing

| Type / Section | Content Directory | Archetype | Section Cascade | Primary Layouts |
| :--- | :--- | :--- | :--- | :--- |
| `blog` | `content/blog/` | `archetypes/blog.md` | Section `blog` | `layouts/blog/list.html`, `single.html` |
| `workshops` | `content/workshops/` | `archetypes/workshops.md` | `cascade.type = "workshops"` | `layouts/workshops/list.html`, `single.html` |
| `student-talks` | `content/neuromorphic-computing/student-talks/` | `archetypes/student-talks.md` | `cascade.type = "student-talks"` | `layouts/student-talks/list.html`, `single.html` |
| `hacking-hours` | `content/neuromorphic-computing/hacking-hours/` | `archetypes/hacking-hours.md` | `cascade.type = "hacking-hours"` | `layouts/hacking-hours/list.html`, `single.html` |
| `neuromorphic-hardware` | `content/neuromorphic-computing/hardware/<slug>/` | `archetypes/neuromorphic-hardware.md` | `cascade.type = "neuromorphic-hardware"` | `layouts/neuromorphic-hardware/list.html`, `single.html` |
| `neuromorphic-software` | `content/neuromorphic-computing/software/<category>/<slug>/` | `archetypes/neuromorphic-software.md` | `cascade.type = "neuromorphic-software"` | `layouts/neuromorphic-software/list.html`, `single.html` |
| `initiatives` | `content/neuromorphic-computing/initiatives/<slug>/` | `archetypes/initiatives.md` | `cascade.type = "initiatives"` | `layouts/initiatives/list.html`, `single.html` |
| `community-resources` | `content/neuromorphic-computing/community-resources/` | `archetypes/community-resources.md` | `cascade.type = "community-resources"` | `layouts/community-resources/list.html`, `single.html` |
| `research` (ONR guide) | `content/neuromorphic-computing/research/` | — | `type: research` | `layouts/research/list.html`, `single.html` |
| `research-papers` | `content/neuromorphic-computing/research/papers/` | `archetypes/research-papers.md` | `cascade.type = "research-papers"` | `layouts/research-papers/list.html`, `single.html` |
| `contributors` | `content/contributors/` | `archetypes/contributors.md` | Section `contributors` | `layouts/contributors/list.html`, `single.html` |
| `volunteer-opportunities` | `content/volunteer-opportunities/` | `archetypes/volunteer-opportunities.md` | Section `volunteer-opportunities` | `layouts/volunteer-opportunities/list.html`, `single.html` |
| `community-projects` | `content/getting-involved/solving-neuromorphic-computings-key-challenges/` | — | `layout: "community-projects"` | `layouts/community-projects.html` |

* **Declarative Schema Registry (`data/schema.toml`)**: Single source of truth for content enums, contributor fields, required site links, section cascades, non-event deliverable labels, and deprecated front-matter keys—consumed by Hugo (`content-type-label.html`, `author-card.html`) and Node (`validateContent.js`, `normalizeContent.js`, `buildSiteGraph.js`).
* **Uniform Bundles & Permalinks**: All leaf entries (including `initiatives`) live as leaf bundles (`<slug>/index.md`) without front-matter `url:` overrides or redundant cascaded `type:` keys (pruned automatically by `normalizeContent.js`). `content/neuromorphic-computing/hacking-hours/` publishes under `/neuromorphic-computing/software/hacking-hours/` via `[[permalinks]]` in `config/_default/hugo.toml`, with `/neuromorphic-computing/hacking-hours/*` redirecting there via `_index.md` alias and `data/redirects.toml`.
* **Taxonomies Disabled Pending Redesign**: `disableKinds = ["taxonomy", "term"]` in `config/_default/hugo.toml` suppresses all `/tags/` and `/categories/` taxonomy/term pages, feeds, and sitemap entries until a structured site-wide taxonomy is designed. Front-matter `tags` remains a plain page parameter used by `[related]`, `logic/get-onr-updates.html`, and `home.KnowledgeGraph.json`.

## Contributor, Governance & Initiative Schema

* **Canonical Governance (`data/governance.toml`)**: Single source of truth for `core_leadership_team`, `past_leadership_terms`, `voting_members`, and `founders`. Consumed by `display-*` shortcodes, `scripts/buildSiteGraph.js` (via `governance_source` on governance initiatives without duplicating `contributors:`, setting `is_governance = true` on Voting Members and Core Leadership officers while `Founding Advisor` remains foundational).
* **Contributor Profiles (`content/contributors/<slug>/index.md`)**: Support optional structured `role`, `affiliation`, `bio_summary`, `expertise`, and `lastmod` fields rendered on profile/directory cards and emitted in Schema.org `Person` JSON-LD (`structured-markup/contributor.html`) and Hugo's native search metadata hook (`layouts/_build/search-meta.html`).
* **Initiatives & Stewardship Sections**: Use explicit `status` (`active` | `paused` | `completed` | `foundational`), optional `profile_badge`, optional `stewardship_target`, and date-bounded `contributors` entries (`slug`/`name`, `role`, `since`, `until`, `active`).
* **Event Attribution**: Featured speakers/presenters live in `author`, while event hosts and stream/media coordinators live in `production_credits` (`role: "Host"`, `"Media Operations"`, etc.).
* **Organization Entity Graph (`data/organizations.toml`)**: Canonical SSOT for manufacturers, labs, universities, and sponsors resolved canonical-first via `logic/get-organization-index.html` and `helpers/resolve-organization.html` (emitting stable `@id` IRIs). Hardware, software, contributors, and `data/supporters.toml` link via `org_slug`, while `data/endorsements.toml` and `data/homepage.toml` reference contributors by `slug`. *Roadmap note (Organizations UI):* When rolling out the Organizations interface, publish a dereferenceable `/organizations/` index matching `organizations/#<slug>` IRIs and add `CollectionPage`/`ItemList` JSON-LD for directory listings.
* **AI & Linked-Data Outputs**: Home outputs publish `/graph.json` (`layouts/home.KnowledgeGraph.json`) and `/llms.txt` (`layouts/home.LLMsTxt.txt`) alongside Hugo's native chunked search index (`/_search/`), and `layouts/_partials/structured-markup/` emits `@id`-linked Schema.org `@graph` JSON-LD with cross-referenced `mentions` (`resolve-mentions.html`).

## Design Tokens & Styling (`data/theme.json`, `tailwind.config.js`, `assets/css/`)

* **Single source of design tokens**: `data/theme.json` defines light/dark colors (including WCAG AA compliant `primary_strong`, `primary_hover`, `primary_soft`, `on_primary`, `link`, `link_hover`, `prose_*`, and `blockquote_*`) and font scales; `tailwind.config.js` maps them to Tailwind theme colors, `borderRadius`, `boxShadow`, and typography scale; `assets/css/tokens.css` (compiled via `resources.ExecuteAsTemplate` in `style.html`) injects them as CSS custom properties consumed by `buttons.css`, `typography.css`, `components.css`, and `features.css`.
* **Tailwind CSS Tree-Shaking (`tailwind.config.js`)**: Scans `hugo_stats.json`, `layouts/**/*.html`, `assets/js/**/*.js`, and `content/**/*.md` via Tailwind v3 + PostCSS (`postcss.config.js`) without a separate PurgeCSS pass.
* **Layered pure CSS (`assets/css/` + `tailwindcss/nesting`)**: Concatenated in
  `layouts/_partials/essentials/style.html` (`main.css` + layered stylesheets) and compiled via `css.PostCSS`.
  * `@layer base`: `fonts.css` (self-hosted Inter & Roboto Slab), `base.css` (element defaults, scroll behavior, headings).
  * `@layer components`: `components.css` (`.section`, `.container`, `.content` prose/tables/blockquotes/images, `.contributor-socials`), `buttons.css`, `navigation.css` (navbar, dropdowns, `.mega-menu`, `.mobile-nav-*`, `.footer-*`), `cards.css` (`.card-surface*`, `.date-badge`, `.author-card*`, `.event-card*`, `.involvement-card`, `.link-card`, `.news-card`, `.journey-ribbon-*`), `features.css` (`.content-panel`, `.hero-section`, `.community-partners-section`, `.contributor-timeline`, `.contrib-filter-btn`, `.og-preview-*`, `.cookie-box`, `.filter-panel-glow`, `.support-badge`, etc.), `typography.css` (`.gradient-text`, `nav#TableOfContents` / `nav.sidebar-nav` + `.is-active`, scoped `.content`/`.prose`/`.styled-link` links, footnotes, image attribution captions). All grids use native Tailwind CSS Grid.
* **Lightbox stylesheet (`assets/css/lightbox.css`)**: Concatenated alongside the other `@layer components` stylesheets in `layouts/_partials/essentials/style.html` (prose links and blockquotes live in `typography.css` and `components.css`).

## Software Category Hierarchy

* Software category landing pages live directly under `content/neuromorphic-computing/software/<category>/_index.md` (`title` for H1/SEO, `linkTitle` for concise sidebar/pills/breadcrumbs, `description`, `weight`, optional `icon`, and Markdown body intro).
* Each tool bundle sits inside its home category directory (`content/neuromorphic-computing/software/<home-category>/<slug>/index.md`), deriving its canonical URL without front-matter `url:` overrides.
* Tools belonging to multiple categories list additional category folder slugs under `secondary_categories: [...]`.

## Shared Helpers (`layouts/_partials/helpers/`)

* `page-slug.html`: Canonical slug for any `Page` via `.File.ContentBaseName` (empty on home).
* `to-slice.html`: Normalizes scalar, slice, or `nil` values into a `slice`.
* `has-toc.html`: Returns `true` when `.TableOfContents` contains at least one rendered heading.
* `site-link.html`: Resolves keys from `[params.links]` in `config/_default/params.toml` with canonical defaults.
* `resolve-link.html`: Resolves internal content paths, relative `./`/`../` paths, local bundle resources, `?query`/`#fragments`, `site-link:` URIs, and external `http(s)` links via `site.GetPage` / `relURL`.
* `resolve-supporter-page.html`: Resolves supporter targets by software `slug`, organization `org_slug`, or fallback external `website`.
* `resolve-image.html`: Resolves bundle, `assets/`, `static/`, and external images with SVG/GIF-safe Hugo imaging (`Fill`, `Fit`, `Crop`, `Resize`); also used as the backing resolver for `layouts/_partials/image.html`.
* `resolve-contributor.html`: Maps contributor slug or display name to `(page, name, slug, image_resource)`.
* `resolve-thumbnail.html` & `resolve-og-image.html`: Resolves 16:9 event/page thumbnails `(resource, url, alt)` and absolute OG image URLs.
* `parse-fa-class.html`: Splits Font Awesome class strings into `(style, name)` for `icon.html`.
* `get-event-hosts.html`: Extracts deduplicated host credits from `production_credits` excluding featured authors.
* `content-type-label.html`: Resolves singular/plural badge labels for events, blog posts, resources, and papers.
* `katex.html`: Emits KaTeX CSS when build-time `transform.ToMath` (`render-passthrough.html` / `math.html`) sets `has_math` or `math: true`.

## Cached Logic Partials (`layouts/_partials/logic/`)

* `get-events.html` (`partialCached`): Single-pass index of all event `RegularPages` (`all`, `by_type`, `by_permalink`, `types_by_id`) driven by `data/event-types.toml`.
* `get-event-collections.html` (`partialCached`): Precomputes time-partitioned `past_all`, `past_by_type`, `upcoming_all`, and `upcoming_by_type` event collections from `get-events.html` and `get-event-times.html`.
* `get-tag-index.html` (`partialCached`): Single-pass index of `software_by_slug`, `hardware_by_slug`, `by_software_tag`, `by_hardware_tag`, and `software_counts`.
* `get-software-index.html` (`partialCached`): Single-pass index of `neuromorphic-software` pages sorted by repository stars (`all`, `by_category`, `by_category_meta`, `by_permalink`, `categories`, `main_page`), grouping tools by home category folder and `secondary_categories` while exposing `.title` and `.link_title`.
* `get-contributor-index.html` (`partialCached`): Indexes contributor profiles (`by_slug`, `by_title`) for `resolve-contributor.html` and summary lookups.
* `get-contributor-summaries.html` & `get-initiative-status.html` (`partialCached`): Thin accessors over the precomputed `data/site_graph.json` entity graph generated by `scripts/buildSiteGraph.js` (`initiatives`, `stewardship`, and `contributors`). Profile UI is decomposed under `layouts/_partials/contributors/`.
* `get-onr-updates.html` (`partialCached`): Indexes and sorts `research-papers` and `onr`-tagged blog posts (`updates`, `papers`, `blog_posts`).
* `get-mission-board.html` (`partialCached`): Merges `data/community_projects.toml` and `data/fetched_issues`.
* `get-sorted-hardware.html` (`partialCached`): Groups and sorts hardware pages by release year and date.
* `get-og-assets.html` (cached per page with `.RelPermalink`): Resolves `16x9`, `4x3`, `1x1`, and event `portrait` social assets.
* `get-event-times.html`, `get-sorted-upcoming-events.html`, `get-calendar-urls.html`: Dated event timing, sorting, and calendar export generation (`snake_case` dicts).
* `get-breadcrumbs.html` (cached per page with `.RelPermalink`), `get-repo-info.html`: Navigation and repository star lookups.

## Partial Layout Organization (`layouts/_partials/`)

* `components/`: Reusable UI components (`event-time.html`, `avatar.html`, `avatar-stack.html`, `person-links.html`, `author-card.html`, `event-card.html`, `link-card.html`, `upcoming-event-card.html`, `recent-events-section.html`, `sidebar-nav-guide.html`, `sidebar-on-this-page.html`, `project-item.html`, `software-categories.html`, `software-list.html`, etc.).
* `onr/`: Open Neuromorphic Research guide/promo partials (`page-header-hero.html`, `program-lead.html`, `promo-card.html`, `sidebar-guide.html`).
* `software/`: Software directory partials (`at-a-glance.html`, `mission-board-promo.html`, `resource-counts.html`, `stars-badge.html`).
* `shared/` & `essentials/` & `homepage/` & `structured-markup/`: Shared page shells, global chrome (`footer_explore`, `footer_community`, `footer_legal`), homepage sections, and JSON-LD builders (`structured-markup/person-list.html`).
* External community/repository/issue URLs live in `config/_default/params.toml` under `[params.links]` and are accessed via `helpers/site-link.html`.

## Conventions & Verification

* Use `hugo.Data` (never `site.Data` / `.Site.Data`).
* Resolve all internal links via `helpers/resolve-link.html` or `site.GetPage` (never `relLangURL`).
* Keep business logic in `layouts/_partials/logic/` (`partialCached` where site-wide) using `newScratch` and strict `INPUT CONTRACT` headers (`snake_case` keys with `ctx` for `Page` context; no legacy parameter fallbacks).
* Interactive behaviors live in `assets/js/` as ES modules compiled via Hugo's built-in `js.Build` (esbuild): `ui-core.js` exports shared `onReady`/`getElementByHash`/`createDialog`/focus-trap helpers; `essentials/script.html` builds `assets/js/main.js` while feature scripts—`youtube-lite`, `lightbox-init`, `copy-code`, `calendar-dropdown`, `local-time`, `toc-scrollspy`, `og-image-modal`, `charts`—and `essentials/og-modal.html` load conditionally via `.Page.Store` flags in `baseof.html` and `helpers/page-script.html`).
* Register all Font Awesome SVG icons in `data/used_icons.yml` (`scripts/validateContent.js --strict` verifies icon registration, partial `INPUT CONTRACT` headers, CSS/asset conventions, theme tokens, decorative comments, and partial references).
* Canonical AI agent instructions and invariants live in `AGENTS.md` (ingested automatically by `generate_context.py` so repo docs and AI bundle prompts stay in sync).
* All CI/automation tooling runs on Node.js (`scripts/buildSiteGraph.js`, `scripts/validateContent.js`, `scripts/normalizeContent.js`, `scripts/auditContributors.js`, OG/GitHub pipelines; `normalize_content.py` and `audit_contributors.py` are thin shims). Shared utilities (`parseFrontMatter`, `getCascadedType`, `loadContributors`, `loadEventTypes`, `extractPersonRefsFromFrontMatter`, `TZ_IANA_MAP`, `findFilesWithExt`, `toPosixRel`) live in `scripts/lib/utils.js`, with event types driven centrally from `data/event-types.toml`.
* Run before committing:
  * `npm run normalize` (`node scripts/normalizeContent.js --check`; use `npm run normalize:apply` to write fixes)
  * `npm run validate` (`node scripts/validateContent.js --strict`)
  * `npm run check` (runs `normalize`, `build-graph`, `validate --strict`, and `npm test` via `node --test`)
  * `hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`
  * `HUGO_ENVIRONMENT=production hugo --noBuildLock --gc --minify --cleanDestinationDir --printPathWarnings`
  * `npm run verify:build` (verifies `public/` links, assets, `og:image`/`twitter:image`, JSON-LD syntax & `@id` parity with `/graph.json`, SVG sprites, critical CSS classes, `/graph.json` referential integrity, `/llms.txt`, and `/_search/`; pass `--strict-fragments` via `verify:build:strict`)
