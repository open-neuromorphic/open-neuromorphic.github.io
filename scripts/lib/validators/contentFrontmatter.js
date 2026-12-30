"use strict";

const fs = require('fs/promises');
const path = require('path');
const {
  pathExists,
  findFilesWithExt,
  parseFrontMatter,
  getCascadedType,
  toPosixRel,
  loadSchema,
  loadEventTypes,
  extractPersonRefsFromFrontMatter,
} = require('../utils');

function validateContributorProfile(rel, fm, taxonomyErrors, featuredItemChecks, contributorSocialIcons, schema) {
  const stringFields = (schema.contributor_fields && schema.contributor_fields.string_fields) || [];
  const boolFields = (schema.contributor_fields && schema.contributor_fields.bool_fields) || [];
  if (Array.isArray(fm.social)) {
    for (const [idx, socialItem] of fm.social.entries()) {
      if (!socialItem || typeof socialItem !== 'object') {
        taxonomyErrors.push([rel, `social[${idx}] must be an object`]);
        continue;
      }
      if (!String(socialItem.link || '').trim()) {
        taxonomyErrors.push([rel, `social[${idx}] is missing required 'link'`]);
      }
      if (!String(socialItem.title || '').trim()) {
        taxonomyErrors.push([rel, `social[${idx}] is missing required 'title' for accessible aria-label/tooltip`]);
      }
      if (socialItem.icon != null && String(socialItem.icon).trim() !== '') {
        contributorSocialIcons.push([rel, String(socialItem.icon)]);
      }
    }
  }
  if ('lastmod' in fm && fm.lastmod != null && String(fm.lastmod).trim() !== '') {
    if (Number.isNaN(new Date(fm.lastmod).getTime())) {
      taxonomyErrors.push([rel, `invalid lastmod ${JSON.stringify(fm.lastmod)}`]);
    }
  }
  if ('expertise' in fm && fm.expertise != null && !Array.isArray(fm.expertise)) {
    taxonomyErrors.push([rel, 'expertise must be an array']);
  }
  if ('featured_items' in fm && fm.featured_items != null) {
    if (!Array.isArray(fm.featured_items)) {
      taxonomyErrors.push([rel, 'featured_items must be an array']);
    } else {
      for (const [idx, item] of fm.featured_items.entries()) {
        if (typeof item !== 'string' || !item.trim()) {
          taxonomyErrors.push([rel, `featured_items[${idx}] must be a non-empty path string`]);
        } else {
          featuredItemChecks.push([rel, item.trim()]);
        }
      }
    }
  }
  for (const field of stringFields) {
    if (field in fm && fm[field] != null && typeof fm[field] !== 'string') {
      taxonomyErrors.push([rel, `${field} must be a string`]);
    }
  }
  for (const field of boolFields) {
    if (field in fm && fm[field] != null && typeof fm[field] !== 'boolean') {
      taxonomyErrors.push([rel, `${field} must be a boolean`]);
    }
  }
}

function validateContributorsList(rel, contributors, taxonomyErrors, recordPersonRef) {
  if (!Array.isArray(contributors)) {
    taxonomyErrors.push([rel, 'contributors must be an array']);
    return;
  }
  for (const [idx, entry] of contributors.entries()) {
    if (!entry || typeof entry !== 'object') {
      taxonomyErrors.push([rel, `contributors[${idx}] must be an object`]);
      continue;
    }
    const ref = entry.slug || entry.name;
    if (!ref || !entry.role) {
      taxonomyErrors.push([rel, `contributors[${idx}] requires slug (or name) and role`]);
    } else {
      recordPersonRef(rel, 'contributors', String(ref));
    }
    if ('active' in entry && typeof entry.active !== 'boolean') {
      taxonomyErrors.push([rel, `contributors[${idx}].active must be a boolean`]);
    }
    if (entry.since != null && String(entry.since).trim() !== '') {
      const sDt = new Date(entry.since);
      if (Number.isNaN(sDt.getTime())) {
        taxonomyErrors.push([rel, `contributors[${idx}].since is invalid: ${JSON.stringify(entry.since)}`]);
      } else if (entry.until != null && String(entry.until).trim() !== '') {
        const uDt = new Date(entry.until);
        if (Number.isNaN(uDt.getTime()) || uDt.getTime() < sDt.getTime()) {
          taxonomyErrors.push([rel, `contributors[${idx}].until is invalid or earlier than since`]);
        }
      }
    }
  }
}

async function auditContentFiles({
  root,
  contentDir,
  validSwCats,
  softwareSlugs,
  hardwareSlugs,
  initiativeSlugs,
  orgSlugs = new Set(),
  recordPersonRef,
}) {
  const mdFiles = (await findFilesWithExt(contentDir, ['.md'])).sort();
  const schema = await loadSchema(root);
  const validInitiativeStatuses = new Set((schema.enums && schema.enums.initiative_statuses) || []);
  const validGovernanceSources = new Set((schema.enums && schema.enums.governance_sources) || []);
  const validStackLayers = new Set((schema.enums && schema.enums.stack_layers) || []);
  const validHwAvailability = new Set((schema.enums && schema.enums.hardware_availability) || []);
  const validHwOpenness = new Set((schema.enums && schema.enums.hardware_openness) || []);
  const validHwRealization = new Set((schema.enums && schema.enums.hardware_realization) || []);
  const validEcoOrgTypes = new Set((schema.enums && schema.enums.ecosystem_org_types) || []);
  const deprecatedKeys = (schema.deprecated_keys || []).map((d) => [d.key, d.replacement]);
  const eventTypes = await loadEventTypes(root);
  const indexCache = new Map();
  const validPaths = new Set(['']);
  const stewardshipTargets = [];
  const featuredItemChecks = [];
  const contributorSocialIcons = [];

  const malformedFrontmatter = [];
  const legacyEvents = [];
  const invalidEventDates = [];
  const upcomingFlagEvents = [];
  const eventsMissingType = [];
  const deprecatedParams = [];
  const brokenTags = [];
  const taxonomyErrors = [];
  const missingMediaRefs = [];

  for (const mdPath of mdFiles) {
    const rel = toPosixRel(root, mdPath);
    const relFromContent = path.relative(contentDir, mdPath).split(path.sep).join('/');
    const fileName = path.basename(mdPath);

    if (relFromContent === '_index.md') {
      validPaths.add('');
    } else if (relFromContent.endsWith('/_index.md')) {
      validPaths.add(relFromContent.slice(0, -'/_index.md'.length));
    } else if (relFromContent.endsWith('/index.md')) {
      validPaths.add(relFromContent.slice(0, -'/index.md'.length));
    } else {
      validPaths.add(relFromContent.slice(0, -'.md'.length));
    }

    let fm;
    try {
      fm = parseFrontMatter(await fs.readFile(mdPath, 'utf8'));
    } catch (err) {
      malformedFrontmatter.push([rel, err.message]);
      continue;
    }

    if (typeof fm.url === 'string' && fm.url.trim()) {
      validPaths.add(fm.url.trim().replace(/^\/+|\/+$/g, ''));
    }
    if (Array.isArray(fm.aliases)) {
      for (const alias of fm.aliases) {
        if (typeof alias === 'string' && alias.trim()) {
          validPaths.add(alias.trim().replace(/^\/+|\/+$/g, ''));
        }
      }
    }
    if (!fm || Object.keys(fm).length === 0) continue;
    const recordRef = (src, field, person) => recordPersonRef(src, field, person, fm.draft === true);

    if ('date-end' in fm) deprecatedParams.push([rel, 'date-end (use date_end)']);
    if (fm.layout === 'community_projects') {
      deprecatedParams.push([rel, 'layout: community_projects (use community-projects)']);
    }
    for (const [oldKey, replacement] of deprecatedKeys) {
      if (oldKey in fm) deprecatedParams.push([rel, `${oldKey} (use ${replacement})`]);
    }
    if ('url' in fm) {
      taxonomyErrors.push([rel, "content entries must not set front-matter 'url' (use folder hierarchy or hugo.toml [[permalinks]])"]);
    }
    if ('org_slug' in fm && fm.org_slug != null && String(fm.org_slug).trim() !== '') {
      const orgSlug = String(fm.org_slug).trim();
      if (!orgSlugs.has(orgSlug)) {
        taxonomyErrors.push([rel, `unknown org_slug ${JSON.stringify(orgSlug)} (not in data/organizations.toml)`]);
      }
    }

    if (rel.startsWith('content/contributors/') && fileName === 'index.md') {
      validateContributorProfile(rel, fm, taxonomyErrors, featuredItemChecks, contributorSocialIcons, schema);
    }

    let expectedEventType = null;
    if (fileName !== '_index.md') {
      const matchedEvent = eventTypes.leafEventTypes.find((et) => rel.startsWith(`content/${et.section}/`));
      if (matchedEvent) expectedEventType = matchedEvent.id;
    }

    const rawType = fm.type ? String(fm.type).trim() : null;
    const effectiveType = rawType || (await getCascadedType(mdPath, contentDir, indexCache));

    if (effectiveType === 'ecosystem-organization' && fileName !== '_index.md') {
      const slug = path.basename(path.dirname(mdPath));
      if (fileName !== 'index.md') {
        taxonomyErrors.push([rel, 'ecosystem-organization entries must be leaf bundles (<slug>/index.md)']);
      } else if (!orgSlugs.has(slug)) {
        taxonomyErrors.push([rel, `directory organization slug ${JSON.stringify(slug)} missing from data/organizations.toml`]);
      }
      if (!fm.org_type || !validEcoOrgTypes.has(String(fm.org_type).trim())) {
        taxonomyErrors.push([rel, `invalid or missing org_type ${JSON.stringify(fm.org_type)}`]);
      }
      if (
        fm.collaboration_network &&
        fm.collaboration_network.enabled === true &&
        String(fm.collaboration_network.status || '').trim() === 'preview' &&
        !String(fm.collaboration_network.preview_note || '').trim()
      ) {
        taxonomyErrors.push([rel, 'collaboration_network preview entries require a non-empty preview_note']);
      }
    }

    if (effectiveType === 'initiatives' && fileName !== '_index.md') {
      if (fileName !== 'index.md') {
        taxonomyErrors.push([rel, 'initiative entries must be leaf bundles (<slug>/index.md)']);
      }
      if ('status' in fm && fm.status != null && !validInitiativeStatuses.has(String(fm.status).trim())) {
        taxonomyErrors.push([rel, `invalid initiative status ${JSON.stringify(fm.status)}`]);
      }
      if ('governance_source' in fm && fm.governance_source != null) {
        const gs = String(fm.governance_source).trim();
        if (!validGovernanceSources.has(gs)) {
          taxonomyErrors.push([rel, `invalid governance_source ${JSON.stringify(fm.governance_source)}`]);
        }
        if (Array.isArray(fm.contributors) && fm.contributors.length > 0) {
          taxonomyErrors.push([rel, 'initiatives using governance_source must not duplicate contributors']);
        }
      }
      if ('stewardship_target' in fm && fm.stewardship_target != null && String(fm.stewardship_target).trim() !== '') {
        stewardshipTargets.push([rel, String(fm.stewardship_target).trim()]);
      }
      if ('profile_badge' in fm && fm.profile_badge != null) {
        if (typeof fm.profile_badge !== 'object' || Array.isArray(fm.profile_badge)) {
          taxonomyErrors.push([rel, 'profile_badge must be an object']);
        } else if ('governance' in fm.profile_badge && typeof fm.profile_badge.governance !== 'boolean') {
          taxonomyErrors.push([rel, 'profile_badge.governance must be a boolean']);
        }
      }
    }

    if ('contributors' in fm && fm.contributors != null) {
      validateContributorsList(rel, fm.contributors, taxonomyErrors, recordRef);
    }

    if ('date_end' in fm && fm.date_end != null && String(fm.date_end).trim() !== '') {
      const endDt = new Date(fm.date_end);
      if (Number.isNaN(endDt.getTime())) {
        invalidEventDates.push([rel, `invalid date_end ${JSON.stringify(fm.date_end)}`]);
      } else if (fm.date) {
        const startDt = new Date(fm.date);
        if (!Number.isNaN(startDt.getTime()) && endDt.getTime() < startDt.getTime()) {
          invalidEventDates.push([rel, 'date_end is earlier than date']);
        }
      }
    }

    if ('last_active_year' in fm && fm.last_active_year != null) {
      const layNum = Number(fm.last_active_year);
      if (!Number.isInteger(layNum) || layNum < 2000 || layNum > 2100) {
        taxonomyErrors.push([rel, `invalid last_active_year ${JSON.stringify(fm.last_active_year)}`]);
      }
    }

    if (expectedEventType !== null) {
      if ('start_time' in fm && !('start_datetime' in fm)) legacyEvents.push(rel);
      if ('start_datetime' in fm && fm.start_datetime) {
        const sDt = new Date(fm.start_datetime);
        if (Number.isNaN(sDt.getTime())) {
          invalidEventDates.push([rel, `invalid start_datetime ${JSON.stringify(fm.start_datetime)}`]);
        } else if ('end_datetime' in fm && fm.end_datetime) {
          const eDt = new Date(fm.end_datetime);
          if (Number.isNaN(eDt.getTime())) {
            invalidEventDates.push([rel, `invalid end_datetime ${JSON.stringify(fm.end_datetime)}`]);
          } else if (eDt.getTime() < sDt.getTime()) {
            invalidEventDates.push([rel, 'end_datetime is earlier than start_datetime']);
          }
        }
      }
      if ('upcoming' in fm) upcomingFlagEvents.push([rel, fm.upcoming]);
      if (effectiveType !== expectedEventType) eventsMissingType.push([rel, effectiveType, expectedEventType]);
      if (fm.draft !== true && validStackLayers.size > 0) {
        if (!Array.isArray(fm.stack_layers) || fm.stack_layers.length === 0) {
          taxonomyErrors.push([rel, 'event page requires non-empty stack_layers (layer-01..layer-04)']);
        }
      }
    }

    if ('stack_layers' in fm && fm.stack_layers != null) {
      if (!Array.isArray(fm.stack_layers)) {
        taxonomyErrors.push([rel, 'stack_layers must be an array']);
      } else if (validStackLayers.size > 0) {
        for (const layerId of fm.stack_layers) {
          if (typeof layerId !== 'string' || !validStackLayers.has(layerId)) {
            taxonomyErrors.push([rel, `invalid stack_layers entry ${JSON.stringify(layerId)}`]);
          }
        }
      }
    }

    if ('chapters' in fm && fm.chapters != null) {
      if (!Array.isArray(fm.chapters)) {
        taxonomyErrors.push([rel, 'chapters must be an array']);
      } else {
        for (const [idx, ch] of fm.chapters.entries()) {
          if (!ch || typeof ch !== 'object' || Array.isArray(ch)) {
            taxonomyErrors.push([rel, `chapters[${idx}] must be an object`]);
            continue;
          }
          const hasTime = (typeof ch.time === 'number' && Number.isFinite(ch.time) && ch.time >= 0)
            || (typeof ch.time === 'string' && ch.time.trim() !== '');
          if (!hasTime) taxonomyErrors.push([rel, `chapters[${idx}].time must be a non-empty string or number`]);
          if (typeof ch.title !== 'string' || !ch.title.trim()) {
            taxonomyErrors.push([rel, `chapters[${idx}].title must be a non-empty string`]);
          }
        }
      }
    }

    if (rel.startsWith('content/neuromorphic-computing/software/')) {
      if (fileName === '_index.md') {
        if ('category_id' in fm) deprecatedParams.push([rel, 'obsolete category_id (category slug comes from folder name)']);
        for (const deadKey of ['section_title', 'section_description', 'section']) {
          if (deadKey in fm) deprecatedParams.push([rel, `obsolete ${deadKey} on software category page`]);
        }
      } else {
        if ('category' in fm) deprecatedParams.push([rel, 'obsolete category (home category comes from parent folder)']);
        const homeCat = path.basename(path.dirname(path.dirname(mdPath)));
        if (!validSwCats.has(homeCat)) {
          taxonomyErrors.push([rel, `invalid or missing software home category folder ${JSON.stringify(homeCat)}`]);
        }
        if ('secondary_categories' in fm && fm.secondary_categories != null) {
          if (!Array.isArray(fm.secondary_categories)) {
            taxonomyErrors.push([rel, 'secondary_categories must be an array']);
          } else {
            for (const secCat of fm.secondary_categories) {
              if (!validSwCats.has(secCat)) {
                taxonomyErrors.push([rel, `invalid secondary_categories entry ${JSON.stringify(secCat)}`]);
              } else if (secCat === homeCat) {
                taxonomyErrors.push([rel, `secondary_categories duplicates home category ${JSON.stringify(homeCat)}`]);
              }
            }
          }
        }
      }
    } else if (rel.startsWith('content/neuromorphic-computing/hardware/') && fileName !== '_index.md') {
      if ('category' in fm) deprecatedParams.push([rel, 'obsolete category on hardware entry']);
      if ('organization' in fm && fm.organization != null) {
        if (typeof fm.organization !== 'object' || Array.isArray(fm.organization)) {
          taxonomyErrors.push([rel, 'organization must be a mapping']);
        } else if ('social_media_links' in fm.organization && fm.organization.social_media_links != null) {
          if (typeof fm.organization.social_media_links !== 'object' || Array.isArray(fm.organization.social_media_links)) {
            taxonomyErrors.push([rel, 'organization.social_media_links must be a mapping']);
          }
        }
      }
      if (fm.product && typeof fm.product === 'object' && !Array.isArray(fm.product)) {
        const prod = fm.product;
        if ('announce_date' in prod) {
          deprecatedParams.push([rel, 'product.announce_date (use product.announced_date)']);
        }
        if (prod.availability != null && String(prod.availability).trim() !== '' && validHwAvailability.size > 0) {
          if (!validHwAvailability.has(String(prod.availability).trim())) {
            taxonomyErrors.push([rel, `invalid product.availability ${JSON.stringify(prod.availability)}`]);
          }
        }
        if (prod.openness != null && String(prod.openness).trim() !== '' && validHwOpenness.size > 0) {
          if (!validHwOpenness.has(String(prod.openness).trim())) {
            taxonomyErrors.push([rel, `invalid product.openness ${JSON.stringify(prod.openness)}`]);
          }
        }
        if (prod.realization != null && String(prod.realization).trim() !== '' && validHwRealization.size > 0) {
          if (!validHwRealization.has(String(prod.realization).trim())) {
            taxonomyErrors.push([rel, `invalid product.realization ${JSON.stringify(prod.realization)}`]);
          }
        }
        if ('open_hardware' in prod && prod.open_hardware != null && typeof prod.open_hardware !== 'boolean') {
          taxonomyErrors.push([rel, 'product.open_hardware must be a boolean']);
        }
      }
    }

    for (const [field, person] of extractPersonRefsFromFrontMatter(fm, { includeContributors: false })) {
      recordRef(rel, field, person);
    }

    if (fm.draft !== true) {
      const mediaChecks = [
        ['image', fm.image],
        ['logo', fm.logo],
        ['organization.org_logo', fm.organization && typeof fm.organization === 'object' ? fm.organization.org_logo : null],
        ['speaker_slides', fm.speaker_slides],
        ['speaker_notebook', fm.speaker_notebook],
      ];
      for (const [field, val] of mediaChecks) {
        if (typeof val !== 'string') continue;
        const raw = val.trim();
        if (!raw || /^(?:https?:\/\/|mailto:|#)/.test(raw)) continue;
        const clean = raw.replace(/^\.\//, '').replace(/^\/+/, '');
        const cands = raw.startsWith('../')
          ? [path.resolve(path.dirname(mdPath), raw)]
          : [path.join(path.dirname(mdPath), clean), path.join(root, 'assets', clean), path.join(root, 'static', clean)];
        let found = false;
        for (const c of cands) { if (await pathExists(c)) { found = true; break; } }
        if (!found) missingMediaRefs.push([rel, field, raw]);
      }
    }

    for (const [tagField, validSet] of [
      ['software_tags', softwareSlugs],
      ['hardware_tags', hardwareSlugs],
      ['initiative_tags', initiativeSlugs],
    ]) {
      if (Array.isArray(fm[tagField])) {
        for (const tag of fm[tagField]) {
          if (!validSet.has(tag)) brokenTags.push([rel, tagField, tag]);
        }
      }
    }
  }

  for (const [rel, target] of stewardshipTargets) {
    if (!validPaths.has(target.replace(/^\/+|\/+$/g, ''))) {
      taxonomyErrors.push([rel, `stewardship_target ${JSON.stringify(target)} does not match any content path`]);
    }
  }
  for (const [rel, target] of featuredItemChecks) {
    if (!validPaths.has(target.replace(/^\/+|\/+$/g, ''))) {
      taxonomyErrors.push([rel, `featured_items target ${JSON.stringify(target)} does not match any content path`]);
    }
  }

  return {
    validPaths,
    contributorSocialIcons,
    malformedFrontmatter,
    legacyEvents,
    invalidEventDates,
    upcomingFlagEvents,
    eventsMissingType,
    deprecatedParams,
    brokenTags,
    taxonomyErrors,
    missingMediaRefs,
  };
}

module.exports = { auditContentFiles };
