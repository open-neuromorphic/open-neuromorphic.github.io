# Architecture & Contributor Map

## Content Types & Routing

| Type / Section | Content Directory | Archetype | Section Cascade | Primary Layouts |
| :--- | :--- | :--- | :--- | :--- |
| `blog` | `content/blog/` | `archetypes/blog.md` | Section `blog` | `layouts/blog/list.html`, `single.html` |
| `workshops` | `content/workshops/` | `archetypes/workshops.md` | `cascade.type = "workshops"` | `layouts/workshops/list.html`, `single.html` |
| `student-talks` | `content/neuromorphic-computing/student-talks/` | `archetypes/student-talks.md` | `cascade.type = "student-talks"` | `layouts/student-talks/list.html`, `single.html` |
| `hacking-hours` | `content/neuromorphic-computing/hacking-hours/` | `archetypes/hacking-hours.md` | `cascade.type = "hacking-hours"` | `layouts/hacking-hours/list.html`, `single.html` |
| `neuromorphic-hardware` | `content/neuromorphic-computing/hardware/` | `archetypes/neuromorphic-hardware.md` | `cascade.type = "neuromorphic-hardware"` | `layouts/neuromorphic-hardware/list.html`, `single.html` |
| `neuromorphic-software` | `content/neuromorphic-computing/software/` | `archetypes/neuromorphic-software.md` | `cascade.type = "neuromorphic-software"` | `layouts/neuromorphic-software/list.html`, `single.html` |
| `initiatives` | `content/neuromorphic-computing/initiatives/` | `archetypes/initiatives.md` | `cascade.type = "initiatives"` | `layouts/initiatives/list.html`, `single.html` |
| `community-resources` | `content/neuromorphic-computing/community-resources/` | `archetypes/community-resources.md` | `cascade.type = "community-resources"` | `layouts/community-resources/list.html`, `single.html`, `card.html` |
| `research` (ONR guide) | `content/neuromorphic-computing/research/` | — | `type: research` | `layouts/research/list.html`, `single.html` |
| `research-papers` | `content/neuromorphic-computing/research/papers/` | `archetypes/research-papers.md` | `cascade.type = "research-papers"` | `layouts/research-papers/list.html`, `single.html`, `card.html` |
| `contributors` | `content/contributors/` | `archetypes/contributors.md` | Section `contributors` | `layouts/contributors/list.html`, `single.html` |
| `volunteer-opportunities` | `content/volunteer-opportunities/` | `archetypes/volunteer-opportunities.md` | Section `volunteer-opportunities` | `layouts/volunteer-opportunities/list.html`, `single.html` |
| `community-projects` | `content/getting-involved/solving-neuromorphic-computings-key-challenges/` | — | `layout: "community-projects"` | `layouts/community-projects.html` |

## Shared Helpers (`layouts/_partials/helpers/`)

* `page-slug.html`: Canonical slug for any `Page` via `.File.ContentBaseName` (empty on home).
* `resolve-link.html`: Resolves internal content paths, relative `./` paths, `#fragments`, and external `http(s)` links via `site.GetPage` / `relURL`.
* `resolve-image.html`: Resolves bundle, `assets/`, `static/`, and external images with SVG/GIF-safe Hugo imaging (`Fill`, `Fit`, `Crop`, `Resize`).
* `resolve-contributor.html`: Maps contributor slug or display name to `(Page, Name, Slug, ImageResource)`.
* `resolve-thumbnail.html` & `resolve-og-image.html`: Resolves 16:9 event/page thumbnails and absolute OG image URLs.
* `parse-fa-class.html`: Splits Font Awesome class strings into `(style, name)` for `icon.html`.

## Cached Logic Partials (`layouts/_partials/logic/`)

* `get-tag-index.html` (`partialCached`): Single-pass index of `software_by_slug`, `hardware_by_slug`, `by_software_tag`, `by_hardware_tag`, and `software_counts`.
* `get-contributor-index.html` (`partialCached`): Indexes contributor pages by `by_slug` and lowercase `by_title`.
* `get-contributor-activity.html` (`partialCached`): Indexes authored content, initiatives, and production credits by contributor slug and year.
* `get-mission-board.html` (`partialCached`): Merges `data/community_projects.toml` and `data/fetched_issues`.
* `get-sorted-hardware.html` (`partialCached`): Groups and sorts hardware pages by release year and date.
* `get-event-times.html`, `get-past-events.html`, `get-sorted-upcoming-events.html`, `get-next-occurrence-date.html`, `get-calendar-urls.html`: Event timing, filtering, and calendar export generation.
* `get-breadcrumbs.html`, `get-og-assets.html`, `get-repo-info.html`: Navigation, social assets, and repository star lookups.

## Conventions & Verification

* Use `hugo.Data` (never `site.Data` / `.Site.Data`).
* Resolve all internal links via `helpers/resolve-link.html` or `site.GetPage` (never `relLangURL`).
* Pass `snake_case` keys (with `ctx` for `Page` context) to partials.
* Interactive behaviors live in `assets/js/` and are concatenated in `layouts/_partials/essentials/script.html` (avoid inline `<script>` / `<style>` in partials).
* Run before committing:
  * `python3 scripts/normalize_content.py` (add `--apply` to write front-matter fixes)
  * `hugo --gc --minify --cleanDestinationDir`
  * `node scripts/validateContentTaxonomy.js`
  * `python3 scripts/audit_content.py --strict`
