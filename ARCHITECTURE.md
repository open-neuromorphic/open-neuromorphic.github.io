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
| `community-resources` | `content/neuromorphic-computing/community-resources/` | `archetypes/community-resources.md` | `cascade.type = "community-resources"` | `layouts/community-resources/list.html`, `single.html`, `card.html` |
| `research` (ONR guide) | `content/neuromorphic-computing/research/` | — | `type: research` | `layouts/research/list.html`, `single.html` |
| `research-papers` | `content/neuromorphic-computing/research/papers/` | `archetypes/research-papers.md` | `cascade.type = "research-papers"` | `layouts/research-papers/list.html`, `single.html`, `card.html` |
| `contributors` | `content/contributors/` | `archetypes/contributors.md` | Section `contributors` | `layouts/contributors/list.html`, `single.html` |
| `volunteer-opportunities` | `content/volunteer-opportunities/` | `archetypes/volunteer-opportunities.md` | Section `volunteer-opportunities` | `layouts/volunteer-opportunities/list.html`, `single.html` |
| `community-projects` | `content/getting-involved/solving-neuromorphic-computings-key-challenges/` | — | `layout: "community-projects"` | `layouts/community-projects.html` |

* **Uniform Bundles & Permalinks**: All leaf entries (including `initiatives`) live as leaf bundles (`<slug>/index.md`) without front-matter `url:` overrides. `content/neuromorphic-computing/hacking-hours/` publishes under `/neuromorphic-computing/software/hacking-hours/` via `[[permalinks]]` in `hugo.toml`, with `/neuromorphic-computing/hacking-hours/*` redirecting there via `_index.md` alias and `data/redirects.toml`.

## Contributor, Governance & Initiative Schema

* **Canonical Governance (`data/governance.toml`)**: Single source of truth for `core_leadership_team`, `past_leadership_terms`, `voting_members`, and `founders`. Consumed by `display-*` shortcodes, `helpers/get-initiative-contributors.html` (via `governance_source` on governance initiatives without duplicating `contributors:`), and contributor indexing (`is_governance = true` on Voting Members and Core Leadership officers; `Founding Advisor` remains foundational).
* **Contributor Profiles (`content/contributors/<slug>/index.md`)**: Support optional structured `role`, `affiliation`, `bio_summary`, `expertise`, and `lastmod` fields rendered on profile/directory cards and emitted in Schema.org `Person` JSON-LD (`structured-markup/contributor.html`) and `home.SearchIndex.json`.
* **Initiatives & Stewardship Sections**: Use explicit `status` (`active` | `paused` | `completed` | `foundational`), optional `profile_badge`, optional `stewardship_target`, and date-bounded `contributors` entries (`slug`/`name`, `role`, `since`, `until`, `active`).
* **Event Attribution**: Featured speakers/presenters live in `author`, while event hosts and stream/media coordinators live in `production_credits` (`role: "Host"`, `"Media Operations"`, etc.).
* **Organization Entity Graph (`data/organizations.toml`)**: Canonical registry of hardware manufacturers, labs, universities, and sponsors resolved via `logic/get-organization-index.html` and `helpers/resolve-organization.html`. Hardware, software, and `data/supporters.toml` link via `org_slug` (and `data/supporters.toml` / `data/community_projects.toml` key software entries by `slug` instead of duplicating paths, logos, or repo URLs).

## Design Tokens & Styling (`data/theme.json`, `tailwind.config.js`, `assets/scss/`)

* **Single source of design tokens**: `data/theme.json` defines light/dark colors and font scales; `tailwind.config.js` maps them to Tailwind theme colors, `borderRadius`, `boxShadow`, and typography scale; `layouts/_partials/essentials/head.html` injects `--color-primary`, `--color-secondary`, and `--color-accent` CSS custom properties for runtime light/dark switching.
* **Production PurgeCSS (`postcss.config.js`)**: Scans both `hugo_stats.json` and `assets/js/**/*.js` so utility classes built dynamically in JS (search highlights, calendar dropdowns, modal dialogs, contributor filters) are never purged.
* **9-file layered SCSS (`assets/scss/main.scss`)**:
  * `@layer base`: `_fonts.scss` (self-hosted Inter & Roboto Slab), `_base.scss` (element defaults, scroll behavior, headings).
  * `@layer components`: `_components.scss` (`.section`, `.container`, `.content` prose/tables/blockquotes/images, `.contributor-socials`), `_buttons.scss`, `_navigation.scss` (navbar, dropdowns, `.mega-menu`, `.mobile-nav-*`, `.footer-*`), `_cards.scss` (`.card-surface*`, `.date-badge`, `.author-card*`, `.event-card*`, `.involvement-card`, `.link-card`, `.news-card`, `.journey-ribbon-*`), `_features.scss` (`.content-panel`, `.hero-section`, `.community-partners-section`, `.contributor-timeline`, `.contrib-filter-btn`, `.og-preview-*`, `.cookie-box`, `.filter-panel-glow`, `.support-badge`, etc.), `_typography.scss` (`.gradient-text`, `nav#TableOfContents` / `nav.sidebar-nav` + `.is-active`, scoped `.content`/`.prose`/`.styled-link` links, footnotes, image attribution captions). All grids use native Tailwind CSS Grid.
* **Lightbox stylesheet (`layouts/_partials/essentials/style.html`)**: `lightbox.scss` (compiled alongside `main.scss`; prose links and blockquotes live in `_typography.scss` and `_components.scss`).

## Software Category Hierarchy

* Software category landing pages live directly under `content/neuromorphic-computing/software/<category>/_index.md` (`title` for H1/SEO, `linkTitle` for concise sidebar/pills/breadcrumbs, `description`, `weight`, optional `icon`, and Markdown body intro).
* Each tool bundle sits inside its home category directory (`content/neuromorphic-computing/software/<home-category>/<slug>/index.md`), deriving its canonical URL without front-matter `url:` overrides.
* Tools belonging to multiple categories list additional category folder slugs under `secondary_categories: [...]`.

## Shared Helpers (`layouts/_partials/helpers/`)

* `page-slug.html`: Canonical slug for any `Page` via `.File.ContentBaseName` (empty on home).
* `to-slice.html`: Normalizes scalar, slice, or `nil` values into a `slice`.
* `has-toc.html`: Returns `true` when `.TableOfContents` contains at least one rendered heading.
* `site-link.html`: Resolves keys from `[params.links]` in `config/_default/params.toml` with canonical defaults.
* `resolve-link.html`: Resolves internal content paths, relative `./` paths, `#fragments`, and external `http(s)` links via `site.GetPage` / `relURL`.
* `resolve-supporter-page.html`: Resolves supporter software targets by `slug`, `page_path`, or fallback external `website`.
* `resolve-image.html`: Resolves bundle, `assets/`, `static/`, and external images with SVG/GIF-safe Hugo imaging (`Fill`, `Fit`, `Crop`, `Resize`); also used as the backing resolver for `layouts/_partials/image.html`.
* `resolve-contributor.html`: Maps contributor slug or display name to `(page, name, slug, image_resource)`.
* `resolve-thumbnail.html` & `resolve-og-image.html`: Resolves 16:9 event/page thumbnails `(resource, url, alt)` and absolute OG image URLs.
* `parse-fa-class.html`: Splits Font Awesome class strings into `(style, name)` for `icon.html`.
* `get-event-hosts.html`: Extracts deduplicated host credits from `production_credits` excluding featured authors.
* `format-tenure.html`: Formats date-bounded `since`/`until` spans and active tenure labels.
* `get-initiative-contributors.html`: Resolves initiative contributors from `governance_source` (`data/governance.toml`) or `Params.contributors`.
* `content-type-label.html`: Resolves singular/plural badge labels for events, blog posts, resources, and papers.
* `katex.html`: Emits KaTeX stylesheet and deferred auto-render scripts when `math: true`.

## Cached Logic Partials (`layouts/_partials/logic/`)

* `get-events.html` (`partialCached`): Single-pass index of all event `RegularPages` (`all`, `by_type`, `by_permalink`, `types_by_id`) driven by `data/event-types.toml`.
* `get-event-collections.html` (`partialCached`): Precomputes time-partitioned `past_all`, `past_by_type`, `upcoming_all`, and `upcoming_by_type` event collections from `get-events.html` and `get-event-times.html`.
* `get-tag-index.html` (`partialCached`): Single-pass index of `software_by_slug`, `hardware_by_slug`, `by_software_tag`, `by_hardware_tag`, and `software_counts`.
* `get-software-index.html` (`partialCached`): Single-pass index of `neuromorphic-software` pages sorted by repository stars (`all`, `by_category`, `by_category_meta`, `by_permalink`, `categories`, `main_page`), grouping tools by home category folder and `secondary_categories` while exposing `.title` and `.link_title`.
* `get-contributor-index.html` (`partialCached`): Indexes contributor profiles (`by_slug`, `by_title`) for `resolve-contributor.html` and summary lookups.
* `get-contributor-activity.html` (`partialCached`): Indexes range-based `snake_case` role records (`roles_by_slug` via `get-initiative-status.html`), deliverables (`deliverables_by_slug`), software maintainership, technical tags, and voting-member badges.
* `get-contributor-summaries.html` (`partialCached`): Precomputes the unified directory, spotlights, voting members, and `snake_case` per-slug summaries (`active_initiatives`, `maintained_software`, `timeline`, `profile_badges`, `footprint`, `highlights`, `authored_count`). Profile UI is decomposed under `layouts/_partials/contributors/`.
* `get-onr-updates.html` (`partialCached`): Indexes and sorts `research-papers` and `onr`-tagged blog posts (`updates`, `papers`, `blog_posts`).
* `get-mission-board.html` (`partialCached`): Merges `data/community_projects.toml` and `data/fetched_issues`.
* `get-sorted-hardware.html` (`partialCached`): Groups and sorts hardware pages by release year and date.
* `get-og-assets.html` (cached per page with `.RelPermalink`): Resolves `16x9`, `4x3`, `1x1`, and event `portrait` social assets.
* `get-event-times.html`, `get-sorted-upcoming-events.html`, `get-next-occurrence-date.html`, `get-calendar-urls.html`: Event timing, filtering, and calendar export generation (`snake_case` dicts).
* `get-breadcrumbs.html`, `get-repo-info.html`: Navigation and repository star lookups.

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
* Interactive behaviors live in `assets/js/` (`ui-core.js` provides shared `window.ONM` focus-trap/modal helpers; global scripts concatenate in `essentials/script.html` while page-only scripts load via `helpers/page-script.html` and `block "scripts"`).
* Register all Font Awesome SVG icons in `data/used_icons.yml` (`scripts/validateContent.js --strict` verifies icon registration, partial `INPUT CONTRACT` headers, SCSS collision safety, theme tokens, decorative comments, and partial references).
* All CI/automation tooling runs on Node.js (`scripts/validateContent.js`, `scripts/normalizeContent.js`, `scripts/auditContributors.js`, OG/GitHub pipelines; `normalize_content.py` and `audit_contributors.py` are thin shims). Shared utilities (`parseFrontMatter`, `getCascadedType`, `loadContributors`, `loadEventTypes`, `extractPersonRefsFromFrontMatter`, `TZ_IANA_MAP`, `findFilesWithExt`, `toPosixRel`) live in `scripts/lib/utils.js`, with event types driven centrally from `data/event-types.toml`.
* Run before committing:
  * `python3 scripts/normalize_content.py --check` (add `--apply` to write front-matter fixes)
  * `node scripts/validateContent.js --strict`
  * `hugo --gc --minify --cleanDestinationDir --printPathWarnings`
  * `HUGO_ENVIRONMENT=production hugo --gc --minify --cleanDestinationDir --printPathWarnings`
