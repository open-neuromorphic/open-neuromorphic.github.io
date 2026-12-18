"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');
const {
  pathExists,
  findFilesWithExt,
  parseFrontMatter,
  getCascadedType,
  loadContributors,
} = require('./lib/utils');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');
const LAYOUTS = path.join(ROOT, 'layouts');
const PARTIALS = path.join(LAYOUTS, '_partials');
const ASSETS_JS = path.join(ROOT, 'assets', 'js');
const ASSETS_SCSS = path.join(ROOT, 'assets', 'scss');
const VALID_INITIATIVE_STATUSES = new Set(['active', 'paused', 'completed', 'foundational']);
const REQUIRED_SITE_LINKS = [
  'github_repo',
  'github_dev_content',
  'github_edit_content',
  'github_issues',
  'github_new_issue',
  'github_new_hardware',
  'github_new_software',
  'discord_invite',
  'youtube_channel',
  'contact_email',
];
const FA_MODIFIERS = new Set([
  'fa', 'fa-fw', 'fa-lg', 'fa-sm', 'fa-xs', 'fa-2xs', 'fa-xl', 'fa-2xl',
  'fa-spin', 'fa-pulse', 'fa-beat', 'fa-bounce', 'fa-fade', 'fa-shake',
  'fa-inverse', 'fa-border', 'fa-pull-left', 'fa-pull-right',
]);
const CONTRIBUTOR_STRING_FIELDS = [
  'role',
  'affiliation',
  'bio_summary',
  'location',
  'pronouns',
  'highlight_quote',
];
const CONTRIBUTOR_BOOL_FIELDS = ['hide_avatar', 'hide_from_directory'];

function toPosixRel(targetPath) {
  return path.relative(ROOT, targetPath).split(path.sep).join('/');
}

function parseIconSpec(classString) {
  const parts = String(classString || '').trim().split(/\s+/).filter(Boolean);
  let style = 'solid';
  let faName = '';
  let fallbackName = '';

  for (const part of parts) {
    if (part === 'fas' || part === 'fa-solid' || part === 'solid') {
      style = 'solid';
    } else if (part === 'far' || part === 'fa-regular' || part === 'regular') {
      style = 'regular';
    } else if (part === 'fab' || part === 'fa-brands' || part === 'brands') {
      style = 'brands';
    } else if (FA_MODIFIERS.has(part) || /^fa-([1-9]0?x|rotate-|flip-)/.test(part)) {
      continue;
    } else if (!faName && part.startsWith('fa-')) {
      faName = part.slice(3);
    } else if (!fallbackName) {
      fallbackName = part;
    }
  }
  return { style, name: faName || fallbackName };
}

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

async function auditConfigAndDataLinks(validPaths) {
  const targets = [
    [path.join(ROOT, 'data/event-types.toml'), ['section']],
    [path.join(ROOT, 'data/nav_sidebars.toml'), ['path']],
    [path.join(ROOT, 'data/homepage.toml'), ['cta_link', 'url', 'link']],
    [path.join(ROOT, 'data/supporters.toml'), ['page_path']],
    [path.join(ROOT, 'data/recurring_events.toml'), ['details_page_link']],
    [path.join(ROOT, 'config/_default/menus.en.toml'), ['url']],
  ];
  const taxonomyPrefixes = ['tags/', 'categories/', 'authors/'];
  const broken = [];

  for (const [filePath, keys] of targets) {
    if (!(await pathExists(filePath))) {
      continue;
    }
    const parsed = toml.parse(await fs.readFile(filePath, 'utf8'));
    const links = [];
    extractTomlLinksFromObject(parsed, new Set(keys), links);
    for (const rawLink of links) {
      if (/^(https?:\/\/|mailto:|tel:|#)/.test(rawLink)) {
        continue;
      }
      const pathOnly = rawLink.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
      if (validPaths.has(pathOnly)) {
        continue;
      }
      if (taxonomyPrefixes.some((prefix) => pathOnly.startsWith(prefix))) {
        continue;
      }
      broken.push([toPosixRel(filePath), rawLink]);
    }
  }
  return broken;
}

async function auditGovernanceData(recordPersonRef) {
  const errors = [];
  const govFile = path.join(ROOT, 'data/governance.toml');
  if (!(await pathExists(govFile))) {
    return errors;
  }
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
    for (const entry of parsed[section] || []) {
      checkEntry(section, entry);
    }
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

async function auditTownHallsData(recordPersonRef) {
  const thFile = path.join(ROOT, 'data/town_halls.toml');
  if (!(await pathExists(thFile))) {
    return;
  }
  const parsed = toml.parse(await fs.readFile(thFile, 'utf8'));
  for (const ev of parsed.past_events || []) {
    if (!ev || !Array.isArray(ev.participants)) continue;
    for (const p of ev.participants) {
      recordPersonRef('data/town_halls.toml', 'participants', String(p));
    }
  }
}

async function auditParamsLinks() {
  const paramsFile = path.join(ROOT, 'config/_default/params.toml');
  if (!(await pathExists(paramsFile))) {
    return ['missing config/_default/params.toml'];
  }
  const parsed = toml.parse(await fs.readFile(paramsFile, 'utf8'));
  const links = parsed && parsed.links && typeof parsed.links === 'object' ? parsed.links : {};
  return REQUIRED_SITE_LINKS.filter((k) => !String(links[k] || '').trim());
}

async function auditThemeConfig() {
  const errors = [];
  const themeFile = path.join(ROOT, 'data/theme.json');
  if (!(await pathExists(themeFile))) {
    return ['missing data/theme.json'];
  }
  const theme = JSON.parse(await fs.readFile(themeFile, 'utf8'));
  const themeKeys = ['primary', 'secondary', 'accent', 'body', 'border', 'theme_light', 'theme_dark'];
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

async function auditIcons(layoutFiles) {
  const errors = [];
  const usedIconsPath = path.join(ROOT, 'data/used_icons.yml');
  const declared = new Set();
  if (!(await pathExists(usedIconsPath))) {
    return { errors: [['data/used_icons.yml', 'missing file']], declared };
  }
  const rawYml = await fs.readFile(usedIconsPath, 'utf8');
  const parsedYml = matter(`---\n${rawYml}\n---`).data || {};
  const svgs = Array.isArray(parsedYml.fontawesome_svgs) ? parsedYml.fontawesome_svgs : [];
  const svgBase = path.join(ROOT, 'static/plugins/font-awesome/svgs');
  const hasSvgAssets = await pathExists(svgBase);

  for (const item of svgs) {
    if (!item || !item.style || !item.name) {
      errors.push(['data/used_icons.yml', `invalid icon entry: ${JSON.stringify(item)}`]);
      continue;
    }
    const key = `${item.style}:${item.name}`;
    declared.add(key);
    if (hasSvgAssets) {
      const svgFile = path.join(svgBase, String(item.style), `${item.name}.svg`);
      if (!(await pathExists(svgFile))) {
        errors.push(['data/used_icons.yml', `SVG missing on disk for ${key}`]);
      }
    }
  }

  const checkIconString = (src, rawIcon) => {
    const { style, name } = parseIconSpec(rawIcon);
    if (name && !declared.has(`${style}:${name}`)) {
      errors.push([src, `icon ${JSON.stringify(rawIcon)} (${style}:${name}) is not registered in data/used_icons.yml`]);
    }
  };

  const menusPath = path.join(ROOT, 'config/_default/menus.en.toml');
  if (await pathExists(menusPath)) {
    const menus = toml.parse(await fs.readFile(menusPath, 'utf8'));
    const menuIcons = [];
    extractTomlLinksFromObject(menus, new Set(['icon']), menuIcons);
    for (const ic of menuIcons) checkIconString('config/_default/menus.en.toml', ic);
  }

  const homepagePath = path.join(ROOT, 'data/homepage.toml');
  if (await pathExists(homepagePath)) {
    const homepage = toml.parse(await fs.readFile(homepagePath, 'utf8'));
    const hpIcons = [];
    extractTomlLinksFromObject(homepage, new Set(['icon']), hpIcons);
    for (const ic of hpIcons) checkIconString('data/homepage.toml', ic);
  }

  const socialPath = path.join(ROOT, 'data/social.json');
  if (await pathExists(socialPath)) {
    const social = JSON.parse(await fs.readFile(socialPath, 'utf8'));
    for (const entry of social.main || []) {
      if (entry && entry.icon) checkIconString('data/social.json', entry.icon);
    }
  }

  const iconCallRe = /partial\s+"icon\.html"\s+\(dict\b((?:[^()]|\([^()]*\))*)\)/g;
  for (const filePath of layoutFiles) {
    const raw = await fs.readFile(filePath, 'utf8');
    let match;
    while ((match = iconCallRe.exec(raw)) !== null) {
      const args = match[1];
      const nameMatch = args.match(/"name"\s+"([^"]+)"/);
      if (!nameMatch) continue;
      const styleMatch = args.match(/"style"\s+"([^"]+)"/);
      const styleArgPresent = /"style"\s+/.test(args);
      if (styleArgPresent && !styleMatch) continue;
      const style = styleMatch ? styleMatch[1] : 'solid';
      const name = nameMatch[1];
      if (!declared.has(`${style}:${name}`)) {
        errors.push([toPosixRel(filePath), `literal icon ${style}:${name} is not registered in data/used_icons.yml`]);
      }
    }
  }

  return { errors, declared };
}

async function auditLayouts(layoutFiles) {
  const errors = [];
  const partialRe = /\{\{-?\s*(?:partial|partialCached)\s+"([^"]+)"/g;

  for (const filePath of layoutFiles) {
    const rel = toPosixRel(filePath);
    const raw = await fs.readFile(filePath, 'utf8');

    if (/\{\{\/\*\s*---|\/\/\s*---/.test(raw)) {
      errors.push([rel, 'decorative comment found (forbidden by CI)']);
    }
    if (/\brelLangURL\b/.test(raw)) {
      errors.push([rel, 'relLangURL found (use site.GetPage or helpers/resolve-link.html)']);
    }
    if (/(?:^|[^A-Za-z0-9_])(?:site|\.Site)\.Data\b/.test(raw)) {
      errors.push([rel, 'deprecated site.Data / .Site.Data found (use hugo.Data)']);
    }
    if (rel.startsWith('layouts/_partials/') && !raw.includes('INPUT CONTRACT')) {
      errors.push([rel, 'partial is missing INPUT CONTRACT header']);
    }

    let match;
    while ((match = partialRe.exec(raw)) !== null) {
      const target = match[1];
      const exactPath = path.join(PARTIALS, target);
      const htmlPath = path.join(PARTIALS, `${target}.html`);
      if (!(await pathExists(exactPath)) && !(await pathExists(htmlPath))) {
        errors.push([rel, `missing partial target ${JSON.stringify(target)}`]);
      }
    }
  }
  return errors;
}

async function auditAssets() {
  const errors = [];
  const assetFiles = [
    ...(await findFilesWithExt(ASSETS_JS, ['.js'])),
    ...(await findFilesWithExt(ASSETS_SCSS, ['.scss'])),
  ];

  for (const filePath of assetFiles) {
    const raw = await fs.readFile(filePath, 'utf8');
    if (/\/\/\s*---/.test(raw)) {
      errors.push([toPosixRel(filePath), 'decorative comment found']);
    }
  }

  if (await pathExists(ASSETS_SCSS)) {
    const entries = await fs.readdir(ASSETS_SCSS, { withFileTypes: true });
    const scssNames = new Set(entries.filter((e) => e.isFile() && e.name.endsWith('.scss')).map((e) => e.name));
    for (const name of scssNames) {
      if (!name.startsWith('_') && name !== 'main.scss' && scssNames.has(`_${name}`)) {
        errors.push([`assets/scss/${name}`, `duplicates partial assets/scss/_${name} and breaks @import resolution`]);
      }
    }
  }

  return errors;
}

async function collectBundleDirSlugs(dir) {
  const slugs = new Set();
  if (!(await pathExists(dir))) {
    return slugs;
  }
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory() && (await pathExists(path.join(dir, entry.name, 'index.md')))) {
      slugs.add(entry.name);
    }
  }
  return slugs;
}

async function collectSoftwareLayout(softwareDir) {
  const categorySlugs = new Set();
  const softwareSlugs = new Set();
  const slugToRel = new Map();
  const errors = [];

  if (!(await pathExists(softwareDir))) {
    return { categorySlugs, softwareSlugs, errors };
  }

  const topEntries = await fs.readdir(softwareDir, { withFileTypes: true });
  for (const entry of topEntries) {
    if (!entry.isDirectory()) continue;
    const catDir = path.join(softwareDir, entry.name);
    const hasBranch = await pathExists(path.join(catDir, '_index.md'));
    const hasLeaf = await pathExists(path.join(catDir, 'index.md'));

    if (hasLeaf) {
      errors.push([
        toPosixRel(path.join(catDir, 'index.md')),
        'software bundle must live inside a home category directory (software/<category>/<slug>/index.md)',
      ]);
      continue;
    }
    if (!hasBranch) {
      errors.push([
        toPosixRel(catDir),
        'directory directly under software/ must contain _index.md as a category section',
      ]);
      continue;
    }

    categorySlugs.add(entry.name);
    const subEntries = await fs.readdir(catDir, { withFileTypes: true });
    for (const sub of subEntries) {
      const subPath = path.join(catDir, sub.name);
      if (sub.isDirectory()) {
        const leafPath = path.join(subPath, 'index.md');
        if (!(await pathExists(leafPath))) {
          errors.push([toPosixRel(subPath), 'software bundle directory is missing index.md']);
          continue;
        }
        if (sub.name === entry.name || categorySlugs.has(sub.name)) {
          errors.push([toPosixRel(leafPath), `software slug ${JSON.stringify(sub.name)} collides with a category slug`]);
        }
        if (slugToRel.has(sub.name)) {
          errors.push([
            toPosixRel(leafPath),
            `duplicate software slug ${JSON.stringify(sub.name)} (already defined at ${slugToRel.get(sub.name)})`,
          ]);
        } else {
          slugToRel.set(sub.name, toPosixRel(leafPath));
          softwareSlugs.add(sub.name);
        }
      } else if (sub.name.endsWith('.md') && sub.name !== '_index.md') {
        errors.push([toPosixRel(subPath), 'software entries must be leaf bundles (<slug>/index.md)']);
      }
    }
  }

  for (const slug of softwareSlugs) {
    if (categorySlugs.has(slug)) {
      errors.push([slugToRel.get(slug), `software slug ${JSON.stringify(slug)} collides with a category slug`]);
    }
  }

  return { categorySlugs, softwareSlugs, errors };
}

async function main() {
  const strict = process.argv.includes('--strict');

  const { slugs, titleToSlug } = await loadContributors(CONTENT);

  const softwareDir = path.join(CONTENT, 'neuromorphic-computing/software');
  const { categorySlugs: validSwCats, softwareSlugs, errors: layoutErrors } = await collectSoftwareLayout(softwareDir);
  const hardwareSlugs = await collectBundleDirSlugs(path.join(CONTENT, 'neuromorphic-computing/hardware'));

  const initiativeDir = path.join(CONTENT, 'neuromorphic-computing/initiatives');
  const initiativeSlugs = await collectBundleDirSlugs(initiativeDir);
  if (await pathExists(initiativeDir)) {
    const entries = await fs.readdir(initiativeDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== '_index.md') {
        initiativeSlugs.add(entry.name.slice(0, -'.md'.length));
      }
    }
  }

  const mdFiles = (await findFilesWithExt(CONTENT, ['.md'])).sort();
  const layoutFiles = (await findFilesWithExt(LAYOUTS, ['.html'])).sort();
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
  const nameRefs = [];
  const unknownPeople = [];
  const brokenTags = [];
  const taxonomyErrors = [...layoutErrors];

  const recordPersonRef = (srcRel, field, rawPerson) => {
    if (typeof rawPerson !== 'string') return;
    const clean = rawPerson.trim();
    if (!clean || slugs.has(clean)) return;
    if (titleToSlug.has(clean.toLowerCase())) {
      nameRefs.push([srcRel, field, clean, titleToSlug.get(clean.toLowerCase())]);
    } else {
      unknownPeople.push([srcRel, field, clean]);
    }
  };

  for (const mdPath of mdFiles) {
    const rel = toPosixRel(mdPath);
    const relFromContent = path.relative(CONTENT, mdPath).split(path.sep).join('/');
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

    if (!fm || Object.keys(fm).length === 0) {
      continue;
    }

    if ('date-end' in fm) {
      deprecatedParams.push([rel, 'date-end (use date_end)']);
    }
    if (fm.layout === 'community_projects') {
      deprecatedParams.push([rel, 'layout: community_projects (use community-projects)']);
    }

    if (rel.startsWith('content/contributors/') && fileName === 'index.md') {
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
      for (const field of CONTRIBUTOR_STRING_FIELDS) {
        if (field in fm && fm[field] != null && typeof fm[field] !== 'string') {
          taxonomyErrors.push([rel, `${field} must be a string`]);
        }
      }
      for (const field of CONTRIBUTOR_BOOL_FIELDS) {
        if (field in fm && fm[field] != null && typeof fm[field] !== 'boolean') {
          taxonomyErrors.push([rel, `${field} must be a boolean`]);
        }
      }
    }

    let expectedEventType = null;
    if (rel.startsWith('content/workshops/') && fileName !== '_index.md') {
      expectedEventType = 'workshops';
    } else if (rel.startsWith('content/neuromorphic-computing/student-talks/') && fileName !== '_index.md') {
      expectedEventType = 'student-talks';
    } else if (rel.startsWith('content/neuromorphic-computing/hacking-hours/') && fileName !== '_index.md') {
      expectedEventType = 'hacking-hours';
    }

    const rawType = fm.type ? String(fm.type).trim() : null;
    const effectiveType = rawType || (await getCascadedType(mdPath, CONTENT, indexCache));

    if (effectiveType === 'initiatives' && fileName !== '_index.md') {
      if ('status' in fm && fm.status != null) {
        if (!VALID_INITIATIVE_STATUSES.has(String(fm.status).trim())) {
          taxonomyErrors.push([rel, `invalid initiative status ${JSON.stringify(fm.status)}`]);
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
      if (!Array.isArray(fm.contributors)) {
        taxonomyErrors.push([rel, 'contributors must be an array']);
      } else {
        for (const [idx, entry] of fm.contributors.entries()) {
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

    if ('active_contributors' in fm && fm.active_contributors != null) {
      if (!Array.isArray(fm.active_contributors)) {
        taxonomyErrors.push([rel, 'active_contributors must be an array']);
      } else {
        for (const block of fm.active_contributors) {
          if (!block || typeof block !== 'object') {
            taxonomyErrors.push([rel, 'active_contributors entries must be objects']);
            continue;
          }
          const yrNum = Number(block.year);
          if (!Number.isInteger(yrNum) || yrNum < 2000 || yrNum > 2100) {
            taxonomyErrors.push([rel, `invalid active_contributors year ${JSON.stringify(block.year)}`]);
          }
          if ('active' in block && typeof block.active !== 'boolean') {
            taxonomyErrors.push([rel, `active_contributors.active must be a boolean for year ${block.year}`]);
          }
          if ('names' in block && block.names != null && !Array.isArray(block.names)) {
            taxonomyErrors.push([rel, `active_contributors.names must be an array for year ${block.year}`]);
          }
          if ('roles' in block && block.roles != null) {
            if (!Array.isArray(block.roles)) {
              taxonomyErrors.push([rel, `active_contributors.roles must be an array for year ${block.year}`]);
            } else {
              for (const roleEntry of block.roles) {
                if (!roleEntry || typeof roleEntry !== 'object' || !roleEntry.name || !roleEntry.role) {
                  taxonomyErrors.push([rel, `active_contributors.roles entry must have name and role for year ${block.year}`]);
                } else if ('active' in roleEntry && typeof roleEntry.active !== 'boolean') {
                  taxonomyErrors.push([rel, `active_contributors.roles.active must be a boolean for year ${block.year}`]);
                }
              }
            }
          }
        }
      }
    }

    if (expectedEventType !== null) {
      if ('start_time' in fm && !('start_datetime' in fm)) {
        legacyEvents.push(rel);
      }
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
      if ('upcoming' in fm) {
        upcomingFlagEvents.push([rel, fm.upcoming]);
      }
      if (effectiveType !== expectedEventType) {
        eventsMissingType.push([rel, effectiveType, expectedEventType]);
      }
    }

    if (rel.startsWith('content/neuromorphic-computing/software/')) {
      if (fileName === '_index.md') {
        if ('category_id' in fm) {
          deprecatedParams.push([rel, 'obsolete category_id (category slug comes from folder name)']);
        }
      } else {
        if ('category' in fm) {
          deprecatedParams.push([rel, 'obsolete category (home category comes from parent folder)']);
        }
        if ('url' in fm) {
          taxonomyErrors.push([rel, "software entries must not set front-matter 'url' (derived from home category folder)"]);
        }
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
      if ('category' in fm) {
        deprecatedParams.push([rel, 'obsolete category on hardware entry']);
      }
      if ('url' in fm) {
        taxonomyErrors.push([rel, "hardware entries must not set front-matter 'url'"]);
      }
    }

    for (const field of ['author', 'maintainer', 'maintainers', 'program_lead']) {
      const val = fm[field];
      if (!val) continue;
      const vals = Array.isArray(val) ? val : [val];
      for (const person of vals) {
        recordPersonRef(rel, field, person);
      }
    }

    if (rel === 'content/about/_index.md') {
      for (const field of ['core_leadership_team', 'voting_members', 'founders']) {
        const list = fm[field];
        if (!Array.isArray(list)) continue;
        for (const entry of list) {
          if (entry && typeof entry === 'object') {
            const ref = entry.contributor_slug || entry.name;
            if (ref) recordPersonRef(rel, field, String(ref));
          }
        }
      }
    }

    if (Array.isArray(fm.production_credits)) {
      for (const entry of fm.production_credits) {
        if (entry && typeof entry === 'object' && entry.name) {
          recordPersonRef(rel, 'production_credits', String(entry.name));
        }
      }
    }

    if (Array.isArray(fm.active_contributors)) {
      for (const block of fm.active_contributors) {
        if (!block || typeof block !== 'object') continue;
        if (Array.isArray(block.names)) {
          for (const person of block.names) {
            recordPersonRef(rel, 'active_contributors.names', person);
          }
        }
        if (Array.isArray(block.roles)) {
          for (const roleEntry of block.roles) {
            if (roleEntry && typeof roleEntry === 'object' && roleEntry.name) {
              recordPersonRef(rel, 'active_contributors.roles', String(roleEntry.name));
            }
          }
        }
      }
    }

    const tagChecks = [
      ['software_tags', softwareSlugs],
      ['hardware_tags', hardwareSlugs],
      ['initiative_tags', initiativeSlugs],
    ];
    for (const [tagField, validSet] of tagChecks) {
      const tags = fm[tagField];
      if (Array.isArray(tags)) {
        for (const tag of tags) {
          if (!validSet.has(tag)) {
            brokenTags.push([rel, tagField, tag]);
          }
        }
      }
    }
  }

  for (const [rel, target] of stewardshipTargets) {
    const cleanTarget = target.replace(/^\/+|\/+$/g, '');
    if (!validPaths.has(cleanTarget)) {
      taxonomyErrors.push([rel, `stewardship_target ${JSON.stringify(target)} does not match any content path`]);
    }
  }

  for (const [rel, target] of featuredItemChecks) {
    const cleanTarget = target.replace(/^\/+|\/+$/g, '');
    if (!validPaths.has(cleanTarget)) {
      taxonomyErrors.push([rel, `featured_items target ${JSON.stringify(target)} does not match any content path`]);
    }
  }

  const govErrors = await auditGovernanceData(recordPersonRef);
  taxonomyErrors.push(...govErrors);
  await auditTownHallsData(recordPersonRef);

  const brokenDataLinks = await auditConfigAndDataLinks(validPaths);
  const missingSiteLinks = await auditParamsLinks();
  const themeErrors = await auditThemeConfig();
  const { errors: iconErrors, declared: declaredIcons } = await auditIcons(layoutFiles);
  for (const [srcRel, rawIcon] of contributorSocialIcons) {
    const { style, name } = parseIconSpec(rawIcon);
    if (name && !declaredIcons.has(`${style}:${name}`)) {
      iconErrors.push([srcRel, `social icon ${JSON.stringify(rawIcon)} (${style}:${name}) is not registered in data/used_icons.yml`]);
    }
  }
  const templateErrors = await auditLayouts(layoutFiles);
  const assetErrors = await auditAssets();

  console.log(`Contributors indexed: ${slugs.size}`);
  console.log(`Software categories indexed: ${validSwCats.size}, software tools indexed: ${softwareSlugs.size}`);
  console.log(`Malformed front matter files: ${malformedFrontmatter.length}`);
  for (const [rel, msg] of malformedFrontmatter.slice(0, 10)) console.log(`  - ${rel}: ${msg}`);
  console.log(`Events missing start_datetime (legacy start_time): ${legacyEvents.length}`);
  for (const e of legacyEvents.slice(0, 10)) console.log(`  - ${e}`);
  console.log(`Events with invalid start/end datetime: ${invalidEventDates.length}`);
  for (const [rel, msg] of invalidEventDates.slice(0, 10)) console.log(`  - ${rel}: ${msg}`);
  console.log(`Events with obsolete 'upcoming' param: ${upcomingFlagEvents.length}`);
  for (const [e, v] of upcomingFlagEvents.slice(0, 10)) console.log(`  - ${e}: upcoming=${v}`);
  console.log(`Events with missing/mismatched 'type' param: ${eventsMissingType.length}`);
  for (const [rel, actual, expected] of eventsMissingType.slice(0, 10)) {
    console.log(`  - ${rel}: type=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
  }
  console.log(`Deprecated front-matter params: ${deprecatedParams.length}`);
  for (const [rel, msg] of deprecatedParams) console.log(`  - ${rel}: ${msg}`);
  console.log(`Taxonomy & hierarchy errors: ${taxonomyErrors.length}`);
  for (const [rel, msg] of taxonomyErrors.slice(0, 20)) console.log(`  - ${rel}: ${msg}`);
  console.log(`Person refs using display name instead of slug: ${nameRefs.length}`);
  for (const [rel, field, name, slug] of nameRefs.slice(0, 20)) {
    console.log(`  - ${rel} [${field}]: ${JSON.stringify(name)} -> ${slug}`);
  }
  console.log(`Person refs not matching any contributor: ${unknownPeople.length}`);
  console.log(`Broken cross-reference tags: ${brokenTags.length}`);
  for (const [rel, field, tag] of brokenTags) console.log(`  - ${rel} [${field}]: ${JSON.stringify(tag)}`);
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
  console.log(`Asset convention/SCSS errors: ${assetErrors.length}`);
  for (const [src, msg] of assetErrors) console.log(`  - ${src}: ${msg}`);

  const hasStrictFailures =
    legacyEvents.length > 0 ||
    invalidEventDates.length > 0 ||
    upcomingFlagEvents.length > 0 ||
    eventsMissingType.length > 0 ||
    deprecatedParams.length > 0 ||
    taxonomyErrors.length > 0 ||
    brokenTags.length > 0 ||
    brokenDataLinks.length > 0 ||
    missingSiteLinks.length > 0 ||
    themeErrors.length > 0 ||
    iconErrors.length > 0 ||
    templateErrors.length > 0 ||
    assetErrors.length > 0;

  if (malformedFrontmatter.length > 0 || (strict && hasStrictFailures)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Error executing content validation:', err);
  process.exit(1);
});
