"use strict";

const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');
const { pathExists, toPosixRel, loadSchema } = require('../utils');

function extractTomlLinksFromObject(node, keySet, found) {
  if (Array.isArray(node)) {
    for (const item of node) {
      extractTomlLinksFromObject(item, keySet, found);
    }
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (keySet.has(k) && typeof v === 'string' && v.trim()) {
        found.push(v.trim());
      } else {
        extractTomlLinksFromObject(v, keySet, found);
      }
    }
  }
}

async function auditConfigAndDataLinks(root, validPaths) {
  const targets = [
    [path.join(root, 'data/event-types.toml'), ['section']],
    [path.join(root, 'data/stack_layers.toml'), ['path']],
    [path.join(root, 'data/nav_sidebars.toml'), ['path']],
    [path.join(root, 'data/homepage.toml'), ['cta_link', 'url', 'link']],
    [path.join(root, 'config/_default/menus.en.toml'), ['url', 'pageRef']],
  ];
  const taxonomyPrefixes = ['tags/', 'categories/', 'authors/'];
  const extendedPaths = new Set(validPaths);
  const broken = [];

  const hugoCfgPath = path.join(root, 'config/_default/hugo.toml');
  let hugoCfg = null;
  let taxonomiesDisabled = false;
  if (await pathExists(hugoCfgPath)) {
    hugoCfg = toml.parse(await fs.readFile(hugoCfgPath, 'utf8'));
    const disabledKinds = new Set(
      (Array.isArray(hugoCfg.disableKinds) ? hugoCfg.disableKinds : [])
        .map((k) => String(k).toLowerCase())
    );
    taxonomiesDisabled = disabledKinds.has('taxonomy') && disabledKinds.has('term');
    for (const pm of hugoCfg.permalinks || []) {
      if (pm && typeof pm.pattern === 'string') {
        const base = pm.pattern.replace(/\/:[^/]+.*$/, '').replace(/^\/+|\/+$/g, '');
        if (base) extendedPaths.add(base);
      }
    }
  }

  for (const [filePath, keys] of targets) {
    if (!(await pathExists(filePath))) continue;
    const parsed = toml.parse(await fs.readFile(filePath, 'utf8'));
    const links = [];
    extractTomlLinksFromObject(parsed, new Set(keys), links);
    for (const rawLink of links) {
      if (/^(https?:\/\/|mailto:|tel:|#)/.test(rawLink)) continue;
      const pathOnly = rawLink.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
      if (extendedPaths.has(pathOnly)) continue;
      if (!taxonomiesDisabled && taxonomyPrefixes.some((prefix) => pathOnly.startsWith(prefix))) continue;
      broken.push([toPosixRel(root, filePath), rawLink]);
    }
  }

  const redirPath = path.join(root, 'data/redirects.toml');
  if (await pathExists(redirPath)) {
    const parsed = toml.parse(await fs.readFile(redirPath, 'utf8'));
    for (const rule of parsed.redirects || []) {
      if (!rule || typeof rule.target !== 'string') continue;
      const rawTarget = rule.target.trim();
      if (/^https?:\/\//.test(rawTarget)) continue;
      const base = rawTarget.replace(/:splat.*$/, '').split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
      if (base && !extendedPaths.has(base)) broken.push(['data/redirects.toml', rawTarget]);
    }
  }

  if (hugoCfg) {
    const expandGlob = (raw) => {
      const s = String(raw || '').trim();
      const parts = s.startsWith('{') && s.endsWith('}') ? s.slice(1, -1).split(',') : [s];
      return parts.map((p) => p.trim().replace(/\/\*\*$/, '').replace(/^\/+|\/+$/g, '')).filter(Boolean);
    };
    const cfgPaths = [
      ...(hugoCfg.search && Array.isArray(hugoCfg.search.excludes) ? hugoCfg.search.excludes.map((x) => x && x.path) : []),
      ...(Array.isArray(hugoCfg.cascade) ? hugoCfg.cascade.map((x) => x && x.target && x.target.path) : []),
    ];
    for (const rawPath of cfgPaths) {
      if (!rawPath) continue;
      for (const p of expandGlob(rawPath)) {
        if (!extendedPaths.has(p)) broken.push(['config/_default/hugo.toml', p]);
      }
    }
  }
  return broken;
}

async function auditGovernanceData(root, recordPersonRef) {
  const errors = [];
  const govFile = path.join(root, 'data/governance.toml');
  if (!(await pathExists(govFile))) return errors;
  const parsed = toml.parse(await fs.readFile(govFile, 'utf8'));
  const checkEntry = (section, entry) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(['data/governance.toml', `${section} entry must be an object`]);
      return;
    }
    const ref = entry.slug || entry.name;
    if (!ref) {
      errors.push(['data/governance.toml', `${section} entry missing slug or name`]);
    } else {
      recordPersonRef('data/governance.toml', section, String(ref));
    }
    if (entry.since != null) {
      const sDt = new Date(entry.since);
      if (Number.isNaN(sDt.getTime())) {
        errors.push(['data/governance.toml', `${section} invalid since ${JSON.stringify(entry.since)}`]);
      } else if (entry.until != null) {
        const uDt = new Date(entry.until);
        if (Number.isNaN(uDt.getTime()) || uDt.getTime() < sDt.getTime()) {
          errors.push(['data/governance.toml', `${section} invalid until ${JSON.stringify(entry.until)}`]);
        }
      }
    }
  };

  for (const section of ['core_leadership_team', 'voting_members', 'founders']) {
    for (const entry of parsed[section] || []) checkEntry(section, entry);
  }
  for (const term of parsed.past_leadership_terms || []) {
    if (term.since != null && Number.isNaN(new Date(term.since).getTime())) {
      errors.push(['data/governance.toml', `past_leadership_terms invalid since ${JSON.stringify(term.since)}`]);
    }
    if (term.until != null && Number.isNaN(new Date(term.until).getTime())) {
      errors.push(['data/governance.toml', `past_leadership_terms invalid until ${JSON.stringify(term.until)}`]);
    }
    for (const officer of term.officers || []) {
      checkEntry('past_leadership_terms.officers', officer);
    }
  }
  return errors;
}

async function auditTownHallsData(root, recordPersonRef) {
  const thFile = path.join(root, 'data/town_halls.toml');
  if (!(await pathExists(thFile))) return;
  const parsed = toml.parse(await fs.readFile(thFile, 'utf8'));
  for (const ev of parsed.past_events || []) {
    if (!ev || !Array.isArray(ev.participants)) continue;
    for (const p of ev.participants) {
      recordPersonRef('data/town_halls.toml', 'participants', String(p));
    }
  }
}

async function auditHomepageAndEndorsementsData(root, recordPersonRef) {
  const hpFile = path.join(root, 'data/homepage.toml');
  if (await pathExists(hpFile)) {
    const parsed = toml.parse(await fs.readFile(hpFile, 'utf8'));
    for (const r of parsed.journey_ribbons || []) {
      const ref = r && (r.primary_contributor_slug || r.primary_contributor_name);
      if (ref) recordPersonRef('data/homepage.toml', 'journey_ribbons', String(ref));
    }
  }
  const endFile = path.join(root, 'data/endorsements.toml');
  if (await pathExists(endFile)) {
    const parsed = toml.parse(await fs.readFile(endFile, 'utf8'));
    for (const e of parsed.endorsements || []) {
      const ref = e && (e.slug || e.name);
      if (ref) recordPersonRef('data/endorsements.toml', 'endorsements', String(ref));
    }
  }
}

async function loadTomlPeopleRefs(root) {
  const refs = [];
  const collect = (_src, _field, ref) => refs.push(ref);
  await auditGovernanceData(root, collect);
  await auditTownHallsData(root, collect);
  await auditHomepageAndEndorsementsData(root, collect);
  return refs;
}

async function auditParamsLinks(root) {
  const paramsFile = path.join(root, 'config/_default/params.toml');
  if (!(await pathExists(paramsFile))) return ['missing config/_default/params.toml'];
  const schema = await loadSchema(root);
  const required = (schema.links && schema.links.required) || [];
  const parsed = toml.parse(await fs.readFile(paramsFile, 'utf8'));
  const links = parsed && parsed.links && typeof parsed.links === 'object' ? parsed.links : {};
  return required.filter((k) => !String(links[k] || '').trim());
}

async function auditOrganizationsData(root) {
  const errors = [];
  const orgFile = path.join(root, 'data/organizations.toml');
  if (!(await pathExists(orgFile))) return errors;
  const schema = await loadSchema(root);
  const validKinds = new Set((schema.enums && schema.enums.organization_kinds) || []);
  const parsed = toml.parse(await fs.readFile(orgFile, 'utf8'));
  const seen = new Set();
  for (const [idx, org] of (parsed.organizations || []).entries()) {
    if (!org || typeof org !== 'object') {
      errors.push(['data/organizations.toml', `organizations[${idx}] must be an object`]);
      continue;
    }
    const slug = String(org.slug || '').trim();
    const name = String(org.name || '').trim();
    if (!slug || !name) {
      errors.push(['data/organizations.toml', `organizations[${idx}] requires slug and name`]);
      continue;
    }
    if (seen.has(slug)) errors.push(['data/organizations.toml', `duplicate organization slug ${JSON.stringify(slug)}`]);
    seen.add(slug);
    if (org.kind && !validKinds.has(String(org.kind).trim())) {
      errors.push(['data/organizations.toml', `invalid kind ${JSON.stringify(org.kind)} on ${slug}`]);
    }
    if (org.logo != null && String(org.logo).trim() !== '') {
      const cleanLogo = String(org.logo).trim().replace(/^\/+/, '');
      if (!/^https?:\/\//i.test(cleanLogo)) {
        const inAssets = await pathExists(path.join(root, 'assets', cleanLogo));
        const inStatic = await pathExists(path.join(root, 'static', cleanLogo));
        if (!inAssets && !inStatic) {
          errors.push(['data/organizations.toml', `missing logo ${JSON.stringify(org.logo)} on ${slug}`]);
        }
      }
    }
  }
  return errors;
}

async function auditSupportersAndProjectsData(root, softwareSlugs, orgSlugs) {
  const errors = [];
  const supFile = path.join(root, 'data/supporters.toml');
  if (await pathExists(supFile)) {
    const parsed = toml.parse(await fs.readFile(supFile, 'utf8'));
    for (const [tier, list] of Object.entries(parsed)) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        if (item.slug && !softwareSlugs.has(item.slug)) {
          errors.push(['data/supporters.toml', `${tier} unknown software slug ${JSON.stringify(item.slug)}`]);
        }
        if (item.org_slug && !orgSlugs.has(item.org_slug)) {
          errors.push(['data/supporters.toml', `${tier} unknown org_slug ${JSON.stringify(item.org_slug)}`]);
        }
        if (item.hero_display && item.hero_display.slug && !softwareSlugs.has(item.hero_display.slug)) {
          errors.push(['data/supporters.toml', `${tier} unknown hero_display.slug ${JSON.stringify(item.hero_display.slug)}`]);
        }
      }
    }
  }
  const projFile = path.join(root, 'data/community_projects.toml');
  if (await pathExists(projFile)) {
    const parsed = toml.parse(await fs.readFile(projFile, 'utf8'));
    const repoFormatRe = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
    const seenSlugs = new Set();
    const seenRepos = new Set();
    for (const [idx, proj] of (parsed.projects || []).entries()) {
      if (!proj || typeof proj !== 'object') {
        errors.push(['data/community_projects.toml', `projects[${idx}] must be an object`]);
        continue;
      }
      const slug = typeof proj.slug === 'string' ? proj.slug.trim() : '';
      const repo = typeof proj.repo === 'string' ? proj.repo.trim() : '';
      const isExcluded = proj.exclude === true;
      if ('exclude' in proj && typeof proj.exclude !== 'boolean') {
        errors.push(['data/community_projects.toml', `projects[${idx}].exclude must be a boolean`]);
      }
      if (slug) {
        if (!softwareSlugs.has(slug)) {
          errors.push(['data/community_projects.toml', `unknown software slug ${JSON.stringify(slug)}`]);
        }
        const slugKey = slug.toLowerCase();
        if (seenSlugs.has(slugKey)) {
          errors.push(['data/community_projects.toml', `duplicate project slug ${JSON.stringify(slug)}`]);
        }
        seenSlugs.add(slugKey);
      }
      if (repo) {
        if (!repoFormatRe.test(repo)) {
          errors.push(['data/community_projects.toml', `invalid repo format ${JSON.stringify(repo)} (expected "owner/repo")`]);
        }
        const repoKey = repo.toLowerCase();
        if (seenRepos.has(repoKey)) {
          errors.push(['data/community_projects.toml', `duplicate project repo ${JSON.stringify(repo)}`]);
        }
        seenRepos.add(repoKey);
      }
      if (!isExcluded && !slug && !repo) {
        const label = proj.name ? ` (${proj.name})` : '';
        errors.push(['data/community_projects.toml', `projects[${idx}]${label} requires at least one of slug or repo`]);
      }
      for (const urlField of ['docs_url', 'sponsor_url', 'contributing_url']) {
        const rawUrl = proj[urlField];
        if (rawUrl != null && String(rawUrl).trim() !== '' && !/^https?:\/\//i.test(String(rawUrl).trim())) {
          errors.push(['data/community_projects.toml', `projects[${idx}].${urlField} must be an http(s) URL`]);
        }
      }
    }
  }
  return errors;
}

async function auditThemeConfig(root) {
  const errors = [];
  const themeFile = path.join(root, 'data/theme.json');
  if (!(await pathExists(themeFile))) return ['missing data/theme.json'];
  const theme = JSON.parse(await fs.readFile(themeFile, 'utf8'));
  const themeKeys = [
    'primary', 'primary_strong', 'primary_hover', 'primary_soft', 'on_primary',
    'secondary', 'accent', 'link', 'link_hover', 'body', 'border', 'theme_light', 'theme_dark',
    'prose_body', 'prose_muted', 'prose_counters', 'blockquote_bg', 'blockquote_text',
  ];
  const textKeys = ['default', 'dark', 'light'];

  for (const mode of ['default', 'darkmode']) {
    const section = theme && theme.colors && theme.colors[mode];
    if (!section) {
      errors.push(`theme.json missing colors.${mode}`);
      continue;
    }
    for (const key of themeKeys) {
      if (!String((section.theme_color || {})[key] || '').trim()) {
        errors.push(`theme.json empty colors.${mode}.theme_color.${key}`);
      }
    }
    for (const key of textKeys) {
      if (!String((section.text_color || {})[key] || '').trim()) {
        errors.push(`theme.json empty colors.${mode}.text_color.${key}`);
      }
    }
  }
  return errors;
}

async function auditStackLayersData(root) {
  const errors = [];
  const layersFile = path.join(root, 'data/stack_layers.toml');
  if (!(await pathExists(layersFile))) {
    return [['data/stack_layers.toml', 'missing canonical 4-layer stack registry']];
  }
  const schema = await loadSchema(root);
  const expectedIds = (schema.enums && Array.isArray(schema.enums.stack_layers) && schema.enums.stack_layers.length > 0)
    ? schema.enums.stack_layers
    : ['layer-01', 'layer-02', 'layer-03', 'layer-04'];
  const expectedSet = new Set(expectedIds);
  try {
    const parsed = toml.parse(await fs.readFile(layersFile, 'utf8'));
    const layers = Array.isArray(parsed.layers) ? parsed.layers : [];
    if (layers.length !== expectedIds.length) {
      errors.push(['data/stack_layers.toml', `expected ${expectedIds.length} layers, found ${layers.length}`]);
    }
    const seen = new Set();
    for (const [idx, layer] of layers.entries()) {
      if (!layer || typeof layer !== 'object') {
        errors.push(['data/stack_layers.toml', `layers[${idx}] must be an object`]);
        continue;
      }
      const id = String(layer.id || '').trim();
      if (!id || !expectedSet.has(id)) {
        errors.push(['data/stack_layers.toml', `layers[${idx}] invalid id ${JSON.stringify(layer.id)}`]);
      } else if (seen.has(id)) {
        errors.push(['data/stack_layers.toml', `duplicate layer id ${JSON.stringify(id)}`]);
      } else {
        seen.add(id);
      }
      for (const reqField of ['step', 'title', 'short_label', 'summary', 'path', 'cta', 'icon', 'tone']) {
        if (!String(layer[reqField] || '').trim()) {
          errors.push(['data/stack_layers.toml', `layers[${idx}] missing ${JSON.stringify(reqField)}`]);
        }
      }
    }
    for (const reqId of expectedIds) {
      if (!seen.has(reqId)) errors.push(['data/stack_layers.toml', `missing layer ${JSON.stringify(reqId)}`]);
    }
  } catch (err) {
    errors.push(['data/stack_layers.toml', `invalid TOML: ${err.message}`]);
  }
  return errors;
}

async function auditSchemaAndSiteGraph(root) {
  const errors = [];
  const schemaFile = path.join(root, 'data/schema.toml');
  if (!(await pathExists(schemaFile))) {
    errors.push(['data/schema.toml', 'missing canonical schema registry']);
  } else {
    try {
      const parsed = toml.parse(await fs.readFile(schemaFile, 'utf8'));
      for (const sec of ['enums', 'contributor_fields', 'links', 'section_cascades', 'content_types', 'deprecated_keys']) {
        if (!parsed[sec]) errors.push(['data/schema.toml', `missing required section ${JSON.stringify(sec)}`]);
      }
      if (!parsed.enums || !Array.isArray(parsed.enums.stack_layers) || parsed.enums.stack_layers.length === 0) {
        errors.push(['data/schema.toml', 'missing required enums.stack_layers list']);
      }
    } catch (err) {
      errors.push(['data/schema.toml', `invalid TOML: ${err.message}`]);
    }
  }
  errors.push(...(await auditStackLayersData(root)));
  const graphFile = path.join(root, 'data/site_graph.json');
  if (await pathExists(graphFile)) {
    try {
      const g = JSON.parse(await fs.readFile(graphFile, 'utf8'));
      if (!g || !g.meta || g.meta.schema_version !== 1 || !g.contributors || !g.initiatives) {
        errors.push(['data/site_graph.json', 'malformed site_graph.json payload']);
      }
    } catch (err) {
      errors.push(['data/site_graph.json', `invalid JSON: ${err.message}`]);
    }
  }
  return errors;
}

module.exports = {
  extractTomlLinksFromObject,
  auditConfigAndDataLinks,
  auditGovernanceData,
  auditTownHallsData,
  auditHomepageAndEndorsementsData,
  loadTomlPeopleRefs,
  auditOrganizationsData,
  auditSupportersAndProjectsData,
  auditParamsLinks,
  auditStackLayersData,
  auditSchemaAndSiteGraph,
  auditThemeConfig,
};
