"use strict";

const fs = require('fs/promises');
const path = require('path');
const { findFilesWithExt, loadContributors, loadOrganizations } = require('./lib/utils');
const {
  auditConfigAndDataLinks,
  auditGovernanceData,
  auditTownHallsData,
  auditHomepageAndEndorsementsData,
  auditOrganizationsData,
  auditSupportersAndProjectsData,
  auditParamsLinks,
  auditSchemaAndSiteGraph,
  auditThemeConfig,
} = require('./lib/validators/configAndData');
const {
  parseIconSpec,
  auditIcons,
  auditLayouts,
  auditPartialContracts,
  auditDomBindings,
  auditAssets,
} = require('./lib/validators/assetsAndTemplates');
const {
  collectBundleDirSlugs,
  collectSoftwareLayout,
} = require('./lib/validators/softwareLayout');
const { auditContentFiles } = require('./lib/validators/contentFrontmatter');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');
const LAYOUTS = path.join(ROOT, 'layouts');
const PARTIALS = path.join(LAYOUTS, '_partials');
const ASSETS_JS = path.join(ROOT, 'assets', 'js');
const ASSETS_CSS = path.join(ROOT, 'assets', 'css');
const SLUG_SHAPED_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

async function main() {
  const strict = process.argv.includes('--strict');
  const strictMedia = process.argv.includes('--strict-media');
  const asJson = process.argv.includes('--json');
  const { slugs, titleToSlug } = await loadContributors(CONTENT);
  const orgIndex = await loadOrganizations(ROOT);

  const softwareDir = path.join(CONTENT, 'neuromorphic-computing/software');
  const { categorySlugs: validSwCats, softwareSlugs, errors: layoutErrors } =
    await collectSoftwareLayout(ROOT, softwareDir);
  const hardwareSlugs = await collectBundleDirSlugs(path.join(CONTENT, 'neuromorphic-computing/hardware'));
  const initiativeSlugs = await collectBundleDirSlugs(path.join(CONTENT, 'neuromorphic-computing/initiatives'));
  const layoutFiles = (await findFilesWithExt(LAYOUTS, ['.html', '.xml', '.json', '.txt'])).sort();

  const nameRefs = [];
  const unknownPeople = [];
  const unknownSlugs = [];
  const recordPersonRef = (srcRel, field, rawPerson, isDraft = false) => {
    if (typeof rawPerson !== 'string') return;
    const clean = rawPerson.trim();
    if (!clean || slugs.has(clean)) return;
    if (orgIndex.slugs.has(clean) || orgIndex.byName.has(clean.toLowerCase())) return;
    if (titleToSlug.has(clean.toLowerCase())) {
      nameRefs.push([srcRel, field, clean, titleToSlug.get(clean.toLowerCase())]);
    } else if (!isDraft && SLUG_SHAPED_RE.test(clean)) {
      unknownSlugs.push([srcRel, field, clean]);
    } else {
      unknownPeople.push([srcRel, field, clean]);
    }
  };

  const contentAudit = await auditContentFiles({
    root: ROOT,
    contentDir: CONTENT,
    validSwCats,
    softwareSlugs,
    hardwareSlugs,
    initiativeSlugs,
    orgSlugs: orgIndex.slugs,
    recordPersonRef,
  });

  const taxonomyErrors = [...layoutErrors, ...contentAudit.taxonomyErrors];
  taxonomyErrors.push(...(await auditGovernanceData(ROOT, recordPersonRef)));
  taxonomyErrors.push(...(await auditOrganizationsData(ROOT)));
  taxonomyErrors.push(...(await auditSupportersAndProjectsData(ROOT, softwareSlugs, orgIndex.slugs)));
  taxonomyErrors.push(...(await auditSchemaAndSiteGraph(ROOT)));
  await auditTownHallsData(ROOT, recordPersonRef);
  await auditHomepageAndEndorsementsData(ROOT, recordPersonRef);

  const brokenDataLinks = await auditConfigAndDataLinks(ROOT, contentAudit.validPaths);
  const missingSiteLinks = await auditParamsLinks(ROOT);
  const themeErrors = await auditThemeConfig(ROOT);
  const assetFiles = [
    ...layoutFiles,
    ...(await findFilesWithExt(ASSETS_JS, ['.js'])),
    ...(await findFilesWithExt(ASSETS_CSS, ['.css'])),
  ];
  const fileCache = new Map(
    await Promise.all(assetFiles.map(async (f) => [f, await fs.readFile(f, 'utf8')]))
  );
  const { errors: iconErrors, declared: declaredIcons } = await auditIcons(ROOT, layoutFiles, fileCache);
  for (const [srcRel, rawIcon] of contentAudit.contributorSocialIcons) {
    const { style, name } = parseIconSpec(rawIcon);
    if (name && !declaredIcons.has(`${style}:${name}`)) {
      iconErrors.push([srcRel, `social icon ${JSON.stringify(rawIcon)} (${style}:${name}) is not registered in data/used_icons.yml`]);
    }
  }
  const templateErrors = [
    ...(await auditLayouts(ROOT, PARTIALS, layoutFiles, fileCache)),
    ...(await auditPartialContracts(ROOT, PARTIALS, layoutFiles, fileCache)),
  ];
  const assetErrors = [
    ...(await auditAssets(ROOT, ASSETS_JS, ASSETS_CSS, fileCache)),
    ...(await auditDomBindings(ROOT, layoutFiles, ASSETS_JS, fileCache)),
  ];

  const hasStrictFailures =
    contentAudit.legacyEvents.length > 0 ||
    contentAudit.invalidEventDates.length > 0 ||
    contentAudit.upcomingFlagEvents.length > 0 ||
    contentAudit.eventsMissingType.length > 0 ||
    contentAudit.deprecatedParams.length > 0 ||
    taxonomyErrors.length > 0 ||
    nameRefs.length > 0 ||
    unknownSlugs.length > 0 ||
    contentAudit.brokenTags.length > 0 ||
    brokenDataLinks.length > 0 ||
    missingSiteLinks.length > 0 ||
    themeErrors.length > 0 ||
    iconErrors.length > 0 ||
    templateErrors.length > 0 ||
    assetErrors.length > 0 ||
    (strictMedia && contentAudit.missingMediaRefs.length > 0);

  if (asJson) {
    console.log(JSON.stringify({
      ok: contentAudit.malformedFrontmatter.length === 0 && (!strict || !hasStrictFailures),
      strict,
      counts: {
        contributors: slugs.size, organizations: orgIndex.slugs.size,
        software_categories: validSwCats.size, software_tools: softwareSlugs.size,
        malformed_frontmatter: contentAudit.malformedFrontmatter.length,
        legacy_events: contentAudit.legacyEvents.length,
        invalid_event_dates: contentAudit.invalidEventDates.length,
        upcoming_flag_events: contentAudit.upcomingFlagEvents.length,
        events_missing_type: contentAudit.eventsMissingType.length,
        deprecated_params: contentAudit.deprecatedParams.length,
        taxonomy_errors: taxonomyErrors.length, name_refs: nameRefs.length,
        unknown_slugs: unknownSlugs.length, unknown_people: unknownPeople.length, broken_tags: contentAudit.brokenTags.length,
        broken_data_links: brokenDataLinks.length, missing_site_links: missingSiteLinks.length,
        theme_errors: themeErrors.length, icon_errors: iconErrors.length,
        template_errors: templateErrors.length, asset_errors: assetErrors.length,
        missing_media_refs: contentAudit.missingMediaRefs.length,
      },
      errors: {
        malformed_frontmatter: contentAudit.malformedFrontmatter,
        legacy_events: contentAudit.legacyEvents, invalid_event_dates: contentAudit.invalidEventDates,
        upcoming_flag_events: contentAudit.upcomingFlagEvents, events_missing_type: contentAudit.eventsMissingType,
        deprecated_params: contentAudit.deprecatedParams, taxonomy_errors: taxonomyErrors,
        name_refs: nameRefs, unknown_slugs: unknownSlugs, broken_tags: contentAudit.brokenTags,
        broken_data_links: brokenDataLinks, missing_site_links: missingSiteLinks,
        theme_errors: themeErrors, icon_errors: iconErrors,
        template_errors: templateErrors, asset_errors: assetErrors,
      },
      warnings: { unknown_people_count: unknownPeople.length, missing_media_refs: contentAudit.missingMediaRefs },
    }, null, 2));
  } else {
    console.log(`Contributors indexed: ${slugs.size}, organizations indexed: ${orgIndex.slugs.size}`);
    console.log(`Software categories indexed: ${validSwCats.size}, software tools indexed: ${softwareSlugs.size}`);
    console.log(`Malformed front matter files: ${contentAudit.malformedFrontmatter.length}`);
    for (const [rel, msg] of contentAudit.malformedFrontmatter.slice(0, 10)) console.log(`  - ${rel}: ${msg}`);
    console.log(`Events missing start_datetime (legacy start_time): ${contentAudit.legacyEvents.length}`);
    for (const e of contentAudit.legacyEvents.slice(0, 10)) console.log(`  - ${e}`);
    console.log(`Events with invalid start/end datetime: ${contentAudit.invalidEventDates.length}`);
    for (const [rel, msg] of contentAudit.invalidEventDates.slice(0, 10)) console.log(`  - ${rel}: ${msg}`);
    console.log(`Events with obsolete 'upcoming' param: ${contentAudit.upcomingFlagEvents.length}`);
    for (const [e, v] of contentAudit.upcomingFlagEvents.slice(0, 10)) console.log(`  - ${e}: upcoming=${v}`);
    console.log(`Events with missing/mismatched 'type' param: ${contentAudit.eventsMissingType.length}`);
    for (const [rel, actual, expected] of contentAudit.eventsMissingType.slice(0, 10)) {
      console.log(`  - ${rel}: type=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
    }
    console.log(`Deprecated front-matter params: ${contentAudit.deprecatedParams.length}`);
    for (const [rel, msg] of contentAudit.deprecatedParams) console.log(`  - ${rel}: ${msg}`);
    console.log(`Taxonomy & hierarchy errors: ${taxonomyErrors.length}`);
    for (const [rel, msg] of taxonomyErrors.slice(0, 20)) console.log(`  - ${rel}: ${msg}`);
    console.log(`Person refs using display name instead of slug: ${nameRefs.length}`);
    for (const [rel, field, name, slug] of nameRefs.slice(0, 20)) {
      console.log(`  - ${rel} [${field}]: ${JSON.stringify(name)} -> ${slug}`);
    }
    console.log(`Person slugs without a contributor profile: ${unknownSlugs.length}`);
    for (const [rel, field, slug] of unknownSlugs) console.log(`  - ${rel} [${field}]: ${JSON.stringify(slug)}`);
    console.log(`Person refs not matching any contributor: ${unknownPeople.length}`);
    console.log(`Broken cross-reference tags: ${contentAudit.brokenTags.length}`);
    for (const [rel, field, tag] of contentAudit.brokenTags) console.log(`  - ${rel} [${field}]: ${JSON.stringify(tag)}`);
    console.log(`Broken internal links in data/menus: ${brokenDataLinks.length}`);
    for (const [src, target] of brokenDataLinks) console.log(`  - ${src}: ${JSON.stringify(target)}`);
    console.log(`Missing required [params.links] keys: ${missingSiteLinks.length}`);
    for (const k of missingSiteLinks) console.log(`  - ${k}`);
    console.log(`Theme token errors: ${themeErrors.length}`);
    for (const msg of themeErrors) console.log(`  - ${msg}`);
    console.log(`Icon registry/usage errors: ${iconErrors.length}`);
    for (const [src, msg] of iconErrors) console.log(`  - ${src}: ${msg}`);
    console.log(`Template convention/partial errors: ${templateErrors.length}`);
    for (const [src, msg] of templateErrors) console.log(`  - ${src}: ${msg}`);
    console.log(`Asset convention/CSS/DOM errors: ${assetErrors.length}`);
    for (const [src, msg] of assetErrors) console.log(`  - ${src}: ${msg}`);
    console.log(`Missing local front-matter media refs (info): ${contentAudit.missingMediaRefs.length}`);
    for (const [rel, field, val] of contentAudit.missingMediaRefs.slice(0, 10)) {
      console.log(`  - ${rel} [${field}]: ${JSON.stringify(val)}`);
    }
  }

  if (contentAudit.malformedFrontmatter.length > 0 || (strict && hasStrictFailures)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Error executing content validation:', err);
  process.exit(1);
});
