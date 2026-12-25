#!/usr/bin/env node
"use strict";

const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');
const {
  pathExists, findFilesWithExt, parseFrontMatter, getCascadedType,
  toPosixRel, loadContributors, loadEventTypes, loadOrganizations, loadSchema,
} = require('./lib/utils');
const {
  cmpStr, toSlice, urlize, formatTopic, parseDate, fmtMonDay, fmtFullShort,
  normalizeRoleEntry, parseRepoInfo, computeInitiativeStatus, classifyDeliverable, buildHighlights,
} = require('./lib/graphHelpers');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');
const OUTPUT_PATH = path.join(ROOT, 'data', 'site_graph.json');

const pushMap = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
const addUniq = (m, seen, sk, mk, v) => { if (seen.has(sk)) return false; seen.add(sk); pushMap(m, mk, v); return true; };

function resolveBuildNow(argv = process.argv.slice(2), env = process.env) {
  let raw = '';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date' && argv[i + 1]) raw = argv[++i];
    else if (argv[i].startsWith('--date=')) raw = argv[i].slice('--date='.length);
  }
  if (!raw && env.SITE_GRAPH_DATE) raw = String(env.SITE_GRAPH_DATE).trim();
  if (raw) {
    const dt = new Date(raw.length === 10 ? `${raw}T00:00:00Z` : raw);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  if (env.SOURCE_DATE_EPOCH && /^\d+$/.test(String(env.SOURCE_DATE_EPOCH).trim())) {
    return new Date(Number(env.SOURCE_DATE_EPOCH) * 1000);
  }
  return new Date();
}

async function buildGraph({ root = ROOT, now = resolveBuildNow() } = {}) {
  const contentRoot = path.join(root, 'content');
  const nowYear = now.getUTCFullYear();
  const nowMs = now.getTime();
  const govPath = path.join(root, 'data', 'governance.toml');
  const starsPath = path.join(root, 'data', 'github_stars.json');
  const governance = (await pathExists(govPath)) ? toml.parse(await fs.readFile(govPath, 'utf8')) : {};
  const starsRaw = (await pathExists(starsPath)) ? JSON.parse(await fs.readFile(starsPath, 'utf8')) : {};
  const starsByLower = new Map(Object.entries(starsRaw).map(([k, v]) => [k.toLowerCase(), v]));
  const schema = await loadSchema(root);
  const contentTypes = schema.content_types || [];
  const eventTypes = await loadEventTypes(root);
  const eventMetaById = new Map(eventTypes.all.map((et) => [et.id, et]));
  const orgIndex = await loadOrganizations(root);
  const { profiles: rawProfiles } = await loadContributors(contentRoot);

  const activeProfiles = new Map();
  const titleToSlug = new Map();
  for (const [slug, info] of Array.from(rawProfiles.entries()).sort((a, b) => cmpStr(a[0], b[0]))) {
    if (info.fm && info.fm.draft === true) continue;
    activeProfiles.set(slug, info);
    if (info.title) titleToSlug.set(info.title.toLowerCase(), slug);
  }
  const resolveContributor = (raw) => {
    const input = String(raw || '').trim();
    if (!input) return { hasPage: false, slug: '', name: '' };
    const slug = activeProfiles.has(input)
      ? input
      : (titleToSlug.get(input.toLowerCase()) || (activeProfiles.has(urlize(input)) ? urlize(input) : null));
    return slug
      ? { hasPage: true, slug, name: activeProfiles.get(slug).title }
      : { hasPage: false, slug: urlize(input), name: input };
  };

  const mdFiles = (await findFilesWithExt(contentRoot, ['.md'])).sort();
  const indexCache = new Map();
  const regularPages = [];
  const sectionPages = [];
  const pageByPath = new Map();
  for (const mdPath of mdFiles) {
    let fm = {};
    try { fm = parseFrontMatter(await fs.readFile(mdPath, 'utf8')); } catch { continue; }
    if (fm.draft === true) continue;
    const base = path.basename(mdPath);
    const isSection = base === '_index.md';
    const rel = toPosixRel(contentRoot, mdPath);
    const cPath = (rel === '_index.md' || rel === 'index.md')
      ? ''
      : rel.replace(/\/_?index\.md$/, '').replace(/\.md$/, '');
    const slug = (base === 'index.md' || base === '_index.md')
      ? (path.dirname(mdPath) === contentRoot ? '' : path.basename(path.dirname(mdPath)))
      : base.replace(/\.md$/, '');
    const section = cPath ? cPath.split('/')[0] : '';
    const type = (fm.type ? String(fm.type).trim() : '') || (await getCascadedType(mdPath, contentRoot, indexCache)) || section;
    const title = String(fm.title || slug || '').trim();
    const page = {
      path: cPath, slug, section, type, isSection, title, titleLower: title.toLowerCase(),
      description: String(fm.description || '').trim(), date: parseDate(fm.date), fm,
    };
    pageByPath.set(cPath, page);
    (isSection ? sectionPages : regularPages).push(page);
  }

  const softwareBySlug = new Map();
  const softwareByPath = new Map();
  const hardwareBySlug = new Map();
  const allSoftware = [];
  for (const page of regularPages) {
    const t = page.type.toLowerCase();
    if (t === 'neuromorphic-software') {
      const item = { page, ...parseRepoInfo(page.fm.source_code, page.fm.stars, starsByLower) };
      allSoftware.push(item);
      if (page.slug) softwareBySlug.set(page.slug, item);
      softwareByPath.set(page.path, item);
    } else if (t === 'neuromorphic-hardware' && page.slug) {
      hardwareBySlug.set(page.slug, page);
    }
  }
  allSoftware.sort((a, b) => b.stars - a.stars || cmpStr(a.page.titleLower, b.page.titleLower));

  const rolesBySlug = new Map();
  const deliverablesBySlug = new Map();
  const softwareBySlugMap = new Map();
  const profileBadgesBySlug = new Map();
  const swTagsBySlug = new Map();
  const hwTagsBySlug = new Map();
  const topicsBySlug = new Map();
  const searchExtrasBySlug = new Map();
  const seen = new Set();
  const allYears = new Set();

  for (const item of allSoftware) {
    for (const mRef of toSlice(item.page.fm.maintainer)) {
      const c = resolveContributor(mRef);
      if (c.hasPage && addUniq(softwareBySlugMap, seen, `sw_${c.slug}|${item.page.path}`, c.slug, item)) {
        for (const hw of toSlice(item.page.fm.hardware_tags).map(String)) {
          addUniq(hwTagsBySlug, seen, `hwt_${c.slug}|${hw}`, c.slug, hw);
        }
      }
    }
  }

  const initiativesObj = {};
  let eventCount = 0;
  for (const page of regularPages) {
    if (page.type.toLowerCase() === 'initiatives') {
      const status = computeInitiativeStatus(page, governance, nowYear, nowMs);
      initiativesObj[page.slug] = status;
      if (page.fm.noindex === true) continue;
      const target = String(page.fm.stewardship_target || '').trim().replace(/^\/+|\/+$/g, '');
      const badgeCfg = page.fm.profile_badge && typeof page.fm.profile_badge === 'object' ? page.fm.profile_badge : null;
      const priority = badgeCfg && Object.keys(badgeCfg).length > 0 ? 0 : 1;
      for (const e of status.entries) {
        const c = resolveContributor(e.ref);
        for (const y of e.years) allYears.add(y);
        if (addUniq(rolesBySlug, seen, `role_${c.slug}|${page.path}|${e.role}|${e.since}|${e.is_active}`, c.slug, {
          path: page.path, title: page.title, titleLower: page.titleLower, role: e.role,
          since: e.since, until: e.until, years: e.years, latest_year: e.latest_year, sort_date: e.sort_date,
          tenure: e.span, is_active: e.is_active, is_stewardship: false,
          is_foundational: status.is_foundational, is_initiative_active: status.is_active,
          stewardship_target: target, priority,
        })) {
          if (addUniq(searchExtrasBySlug, seen, `se_${c.slug}|${page.path}|${e.role}`, c.slug, page.title)) {
            pushMap(searchExtrasBySlug, c.slug, e.role);
          }
          if (c.hasPage && badgeCfg && (status.is_foundational || e.is_active)) {
            pushMap(profileBadgesBySlug, c.slug, {
              label: badgeCfg.from_role === true ? e.role : String(badgeCfg.label || e.role),
              tone: String(badgeCfg.tone || 'indigo'),
              priority: Math.trunc(badgeCfg.priority !== undefined ? Number(badgeCfg.priority) : 2),
              is_governance: Boolean(badgeCfg.governance),
            });
          }
        }
      }
      continue;
    }

    if (page.fm.noindex === true) continue;
    const ctl = classifyDeliverable(page, eventMetaById, eventTypes.leafIds, contentTypes);
    if (!ctl) continue;
    if (ctl.kind === 'event') eventCount += 1;
    if (!page.date) continue;

    const yrStr = String(page.date.year);
    const peopleRecs = [
      ...toSlice(page.fm.author).map((ref) => ({ ref, role: 'Author', is_credit: false })),
      ...(Array.isArray(page.fm.production_credits) ? page.fm.production_credits : [])
        .filter((cr) => cr && typeof cr === 'object' && cr.name)
        .map((cr) => ({ ref: cr.name, role: String(cr.role || 'Contributor'), is_credit: true })),
    ];
    const swTags = toSlice(page.fm.software_tags).map(String);
    const hwTags = toSlice(page.fm.hardware_tags).map(String);
    const topics = [...toSlice(page.fm.expertise_tags), ...toSlice(page.fm.field_of_application_tags)].map(String);
    const coAuthorCount = Math.max(0, toSlice(page.fm.author).length - 1);

    for (const pr of peopleRecs) {
      allYears.add(yrStr);
      const c = resolveContributor(pr.ref);
      if (addUniq(deliverablesBySlug, seen, `deliv_${c.slug}|${page.path}|${pr.role}`, c.slug, {
        path: page.path, title: page.title, titleLower: page.titleLower, year: yrStr,
        sort_date: page.date.iso, date_ts: page.date.ts, date_label: fmtMonDay(page.date),
        full_date_label: fmtFullShort(page.date), co_author_count: coAuthorCount,
        role: pr.role, is_credit: pr.is_credit, type_singular: ctl.singular,
        type_plural: ctl.plural, type_fallback: ctl.fallback,
      })) {
        if (addUniq(searchExtrasBySlug, seen, `se_${c.slug}|${page.path}|${pr.role}`, c.slug, page.title)) {
          pushMap(searchExtrasBySlug, c.slug, pr.role);
        }
        for (const t of swTags) addUniq(swTagsBySlug, seen, `swt_${c.slug}|${t}`, c.slug, t);
        for (const t of hwTags) addUniq(hwTagsBySlug, seen, `hwt_${c.slug}|${t}`, c.slug, t);
        for (const t of topics) addUniq(topicsBySlug, seen, `tpt_${c.slug}|${t.toLowerCase()}`, c.slug, t);
      }
    }
  }

  const stewardshipObj = {};
  const nowYrStr = String(nowYear);
  for (const page of sectionPages) {
    const hasContrib = Array.isArray(page.fm.contributors) && page.fm.contributors.length > 0;
    const maintList = toSlice(page.fm.maintainers);
    if (!hasContrib && maintList.length === 0) continue;

    const recs = hasContrib
      ? page.fm.contributors
          .map((e) => normalizeRoleEntry(e, { defaultRole: 'Lead', defaultYear: nowYear, nowYear, isStewardship: true }))
          .filter(Boolean)
      : maintList.map((ref) => ({
          ref: String(ref),
          role: page.type === 'neuromorphic-hardware' ? 'Hardware Guide Curator'
            : page.type === 'neuromorphic-software' ? 'Software Guide Curator'
            : page.fm.layout === 'community-projects' ? 'Mission Board Operations' : 'Guide Curator',
          since: '', until: '', since_year: nowYear, until_year: nowYear, years: [nowYrStr],
          latest_year: nowYrStr, sort_date: `${nowYrStr}-12-31`, span: 'Ongoing', since_label: '', is_active: true,
        }));
    stewardshipObj[page.path] = recs;

    for (const r of recs) {
      for (const y of r.years) allYears.add(y);
      const c = resolveContributor(r.ref);
      if (addUniq(rolesBySlug, seen, `role_${c.slug}|${page.path}|${r.role}|${r.since}|${r.is_active}`, c.slug, {
        path: page.path, title: page.title, titleLower: page.titleLower, role: r.role,
        since: r.since, until: r.until, years: r.years, latest_year: r.latest_year, sort_date: r.sort_date,
        tenure: r.span, is_active: r.is_active, is_stewardship: true,
        is_foundational: false, is_initiative_active: true, stewardship_target: '', priority: 2,
      })) {
        if (addUniq(searchExtrasBySlug, seen, `se_${c.slug}|${page.path}|${r.role}`, c.slug, page.title)) {
          pushMap(searchExtrasBySlug, c.slug, r.role);
        }
      }
    }
  }

  const votingMembers = [];
  for (const vm of governance.voting_members || []) {
    const ref = String(vm.slug || vm.name || '').trim();
    if (!ref) continue;
    const c = resolveContributor(ref);
    if (c.hasPage) {
      pushMap(profileBadgesBySlug, c.slug, { label: 'Voting Member', tone: 'indigo', priority: 1, is_governance: true });
    }
    votingMembers.push({ ref, slug: c.slug, name: String(vm.name || c.name), role: String(vm.role || 'Voting Member') });
  }

  const bySlugObj = {};
  const directory = [];
  const spotlightCandidates = [];
  const dirCounts = { all: 0, active: 0, governance: 0, maintainer: 0, speaker: 0, host: 0, foundational: 0 };

  for (const [slug, profileInfo] of activeProfiles.entries()) {
    const fm = profileInfo.fm || {};
    const profilePath = `contributors/${slug}`;
    const roles = rolesBySlug.get(slug) || [];
    const deliverables = deliverablesBySlug.get(slug) || [];
    const superseded = new Set(roles.filter((r) => r.is_active && r.stewardship_target).map((r) => r.stewardship_target));

    const activeInitiatives = [];
    const seenAct = new Set();
    const timeline = [];
    const contribYears = new Set();
    let pastRoleCount = 0;

    for (const r of roles) {
      for (const y of r.years) contribYears.add(y);
      if (r.is_active) {
        if (!(r.is_stewardship && superseded.has(r.path)) && !seenAct.has(r.path)) {
          seenAct.add(r.path);
          activeInitiatives.push({
            path: r.path, title: r.title, titleLower: r.titleLower, role: r.role,
            tenure: r.tenure, is_active: true, is_stewardship: r.is_stewardship, priority: r.priority,
          });
        }
      } else {
        const badgeLabel = r.is_foundational ? 'Foundational' : (r.is_initiative_active ? 'Past Role' : 'Past Initiative');
        const badgeTone = r.is_foundational ? 'foundational' : 'historical';
        if (badgeTone !== 'foundational') pastRoleCount += 1;
        timeline.push({
          path: r.path, title: r.title, titleLower: r.titleLower, year: r.latest_year, period: r.tenure,
          date_label: '', full_date_label: '', role: r.role, sort_date: r.sort_date,
          badge_label: badgeLabel, badge_tone: badgeTone, filter_key: urlize(badgeLabel),
          filter_label: badgeLabel, is_credit: false, is_historical_initiative: true,
        });
      }
    }
    activeInitiatives.sort((a, b) => a.priority - b.priority || cmpStr(a.titleLower, b.titleLower));

    const lifetimeBadges = new Map();
    const seenAuth = new Set();
    const seenCred = new Set();
    let authoredCount = 0;
    let authoredDeliverables = 0;
    let creditCount = 0;
    let totalDeliverables = 0;
    let latestAuthored = null;

    for (const d of deliverables) {
      contribYears.add(d.year);
      if (!d.is_credit && !seenAuth.has(d.path)) {
        seenAuth.add(d.path);
        authoredCount += 1;
        if (d.type_plural) {
          lifetimeBadges.set(d.type_plural, (lifetimeBadges.get(d.type_plural) || 0) + 1);
          authoredDeliverables += 1;
          totalDeliverables += 1;
        }
        if (d.date_ts <= nowMs && (!latestAuthored || d.sort_date > latestAuthored.sort_date)) {
          latestAuthored = {
            path: d.path, title: d.title, sort_date: d.sort_date, date_label: d.full_date_label,
            co_author_count: d.co_author_count, badge: d.type_singular || 'Article',
          };
        }
      } else if (d.is_credit && !seenCred.has(d.path)) {
        seenCred.add(d.path);
        creditCount += 1;
        totalDeliverables += 1;
      }
      timeline.push({
        path: d.path, title: d.title, titleLower: d.titleLower, year: d.year, period: '',
        date_label: d.date_label, full_date_label: d.full_date_label, role: d.role, sort_date: d.sort_date,
        badge_label: d.type_fallback, badge_tone: 'standard',
        filter_key: d.is_credit ? 'hosted-crew' : urlize(d.type_fallback),
        filter_label: d.is_credit ? 'Hosted & Crew' : d.type_fallback,
        is_credit: d.is_credit, is_historical_initiative: false,
      });
    }
    timeline.sort((a, b) => cmpStr(b.year, a.year) || cmpStr(b.sort_date, a.sort_date) || cmpStr(a.titleLower, b.titleLower));

    const profileBadges = [];
    const seenBadges = new Set();
    let hasCore = false;
    let hasGov = false;
    let hasFound = false;
    let isFounder = false;
    for (const b of profileBadgesBySlug.get(slug) || []) {
      if (b.tone === 'primary') hasCore = true;
      if (b.is_governance) hasGov = true;
      if (b.tone === 'foundational') hasFound = true;
      if (b.label.toLowerCase() === 'founder') isFounder = true;
      if (!seenBadges.has(b.label)) { seenBadges.add(b.label); profileBadges.push(b); }
    }
    profileBadges.sort((a, b) => a.priority - b.priority || cmpStr(a.label, b.label));

    const maintainedSoftware = (softwareBySlugMap.get(slug) || []).map((sw) => ({
      path: sw.page.path, title: sw.page.title, is_github: sw.is_github, is_gitlab: sw.is_gitlab,
      repo_path: sw.repo_path, repo_url: sw.repo_url, stars: sw.stars, has_stars: sw.has_stars,
    }));

    const fpSw = [];
    const fpSwSeen = new Set();
    for (const sw of maintainedSoftware) {
      if (!fpSwSeen.has(sw.path)) { fpSwSeen.add(sw.path); fpSw.push({ path: sw.path, title: sw.title }); }
    }
    for (const s of swTagsBySlug.get(slug) || []) {
      const sw = softwareBySlug.get(s);
      if (sw && !fpSwSeen.has(sw.page.path)) { fpSwSeen.add(sw.page.path); fpSw.push({ path: sw.page.path, title: sw.page.title }); }
    }
    const fpHw = [];
    const fpHwSeen = new Set();
    for (const h of hwTagsBySlug.get(slug) || []) {
      const hw = hardwareBySlug.get(h);
      if (hw && !fpHwSeen.has(hw.path)) {
        fpHwSeen.add(hw.path);
        fpHw.push({ path: hw.path, title: hw.title, product_name: String(hw.fm.product_name || hw.title) });
      }
    }
    const fpTopics = [];
    const fpTopicSeen = new Set();
    for (const raw of [...toSlice(fm.expertise).map(String), ...(topicsBySlug.get(slug) || [])]) {
      const clean = raw.trim();
      if (clean && !fpTopicSeen.has(clean.toLowerCase())) {
        fpTopicSeen.add(clean.toLowerCase());
        fpTopics.push(formatTopic(clean));
      }
    }
    const footprint = { software: fpSw, hardware: fpHw, topics: fpTopics };
    const highlights = buildHighlights(
      fm, timeline, activeInitiatives.length, maintainedSoftware.length,
      authoredDeliverables, pageByPath, softwareByPath, eventMetaById, eventTypes.leafIds
    );

    const tlCounts = new Map();
    const tlLabels = new Map();
    const tlYears = [];
    const tlYearSet = new Set();
    for (const item of timeline) {
      const fk = item.filter_key || urlize(item.badge_label);
      if (!tlCounts.has(fk)) tlLabels.set(fk, item.filter_label || item.badge_label);
      tlCounts.set(fk, (tlCounts.get(fk) || 0) + 1);
      if (!tlYearSet.has(item.year)) { tlYearSet.add(item.year); tlYears.push(item.year); }
    }
    const tlFilters = Array.from(tlCounts.entries()).map(([key, count]) => ({ key, label: tlLabels.get(key), count }));
    const cleanActive = activeInitiatives.map(({ titleLower, ...rest }) => rest);
    const cleanTimeline = timeline.map(({ titleLower, full_date_label, ...rest }) => rest);

    bySlugObj[slug] = {
      active_initiatives: cleanActive, maintained_software: maintainedSoftware, timeline: cleanTimeline,
      timeline_filters: tlFilters, timeline_years: tlYears, profile_badges: profileBadges,
      footprint, highlights, authored_count: authoredCount,
    };

    if (fm.hide_from_directory !== true) {
      const groups = [];
      if (cleanActive.length > 0) { groups.push('active'); dirCounts.active += 1; }
      if (hasGov) { groups.push('governance'); dirCounts.governance += 1; }
      if (maintainedSoftware.length > 0) { groups.push('maintainer'); dirCounts.maintainer += 1; }
      if (authoredCount > 0) { groups.push('speaker'); dirCounts.speaker += 1; }
      if (creditCount > 0) { groups.push('host'); dirCounts.host += 1; }
      if (hasFound) { groups.push('foundational'); dirCounts.foundational += 1; }

      const yearsUnique = Array.from(contribYears).sort((a, b) => cmpStr(b, a));
      const score = (hasCore ? 400 : 0) + (hasGov ? 60 : 0) + (isFounder ? 220 : (hasFound ? 30 : 0))
        + cleanActive.length * 100 + maintainedSoftware.length * 30 + authoredCount * 5 + creditCount * 2;
      const searchParts = [
        profileInfo.title, fm.description, fm.role, fm.affiliation, fm.bio_summary, fm.location, fm.pronouns,
        ...fpTopics, ...fpSw.map((x) => x.title), ...fpHw.map((x) => x.title),
        ...profileBadges.map((x) => x.label), ...(searchExtrasBySlug.get(slug) || []),
      ].filter(Boolean).map(String);

      const badgesObj = {};
      for (const [k, v] of Array.from(lifetimeBadges.entries()).sort((a, b) => cmpStr(a[0], b[0]))) badgesObj[k] = v;

      directory.push({
        slug, path: profilePath, title: profileInfo.title.toLowerCase(), profile_badges: profileBadges,
        is_founder: isFounder,
        active_initiatives: cleanActive.map(({ path: p, title: t, role, is_active, is_stewardship }) => ({
          path: p, title: t, role, is_active, is_stewardship,
        })),
        maintained_software: maintainedSoftware.map(({ path: p, title: t }) => ({ path: p, title: t })),
        badges: badgesObj, credit_count: creditCount, past_role_count: pastRoleCount,
        total: cleanActive.length + maintainedSoftware.length + totalDeliverables + pastRoleCount,
        latest_year: yearsUnique[0] || '0', years: yearsUnique, groups,
        search_text: Array.from(new Set(searchParts)).join(' ').toLowerCase(), score,
      });

      if (latestAuthored) {
        spotlightCandidates.push({
          slug, profile_path: profilePath, profile_badges: profileBadges,
          title: profileInfo.title.toLowerCase(), page_path: latestAuthored.path,
          page_title: latestAuthored.title, date_label: latestAuthored.date_label,
          co_author_count: latestAuthored.co_author_count, sort_date: latestAuthored.sort_date,
          badge: latestAuthored.badge,
        });
      }
    }
  }

  directory.sort((a, b) => b.score - a.score || cmpStr(a.title, b.title));
  dirCounts.all = directory.length;
  spotlightCandidates.sort((a, b) => cmpStr(b.sort_date, a.sort_date) || cmpStr(a.title, b.title));
  const recentSpotlights = [];
  const seenSp = new Set();
  for (const sp of spotlightCandidates) {
    if (recentSpotlights.length >= 4) break;
    if (!seenSp.has(sp.page_path)) { seenSp.add(sp.page_path); recentSpotlights.push(sp); }
  }

  const sortKeys = (obj) => Object.fromEntries(Object.keys(obj).sort(cmpStr).map((k) => [k, obj[k]]));
  return {
    meta: {
      schema_version: 1,
      counts: {
        contributors: activeProfiles.size,
        initiatives: Object.keys(initiativesObj).length,
        stewardship_sections: Object.keys(stewardshipObj).length,
        software: allSoftware.length,
        hardware: hardwareBySlug.size,
        events: eventCount,
        organizations: orgIndex.slugs.size,
      },
    },
    initiatives: sortKeys(initiativesObj),
    stewardship: sortKeys(stewardshipObj),
    contributors: {
      years_desc: Array.from(allYears).sort((a, b) => cmpStr(b, a)),
      by_slug: bySlugObj,
      directory,
      directory_counts: dirCounts,
      recent_spotlights: recentSpotlights,
      voting_members: votingMembers,
    },
  };
}

async function main() {
  const check = process.argv.includes('--check');
  const graph = await buildGraph();
  const serialized = `${JSON.stringify(graph, null, 2)}\n`;
  if (check) {
    const existing = (await pathExists(OUTPUT_PATH)) ? await fs.readFile(OUTPUT_PATH, 'utf8') : '';
    if (existing !== serialized) {
      console.error('data/site_graph.json is stale or missing. Run `npm run build-graph` to regenerate.');
      process.exit(1);
    }
    console.log('data/site_graph.json is up to date.');
    return;
  }
  await fs.writeFile(OUTPUT_PATH, serialized, 'utf8');
  const c = graph.meta.counts;
  console.log(`Built data/site_graph.json (${c.contributors} contributors, ${c.initiatives} initiatives, ${c.stewardship_sections} stewardship sections).`);
}

if (require.main === module) {
  main().catch((err) => { console.error('Error building site graph:', err); process.exit(1); });
}

module.exports = { buildGraph, resolveBuildNow };
