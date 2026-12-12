"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');
const { pathExists } = require('./lib/utils');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');
const REQUIRED_SITE_LINKS = [
  'github_repo',
  'github_dev_content',
  'github_edit_content',
  'github_issues',
  'github_new_issue',
  'discord_invite',
  'youtube_channel',
  'contact_email',
];

function toPosixRel(targetPath) {
  return path.relative(ROOT, targetPath).split(path.sep).join('/');
}

function parseFrontMatter(raw) {
  const clean = raw.replace(/^\uFEFF/, '');
  if (clean.startsWith('+++')) {
    const parsed = matter(clean, {
      delimiters: '+++',
      language: 'toml',
      engines: {
        toml: (str) => toml.parse(str),
      },
    });
    return parsed.data || {};
  }
  if (clean.startsWith('---')) {
    const parsed = matter(clean);
    return parsed.data || {};
  }
  return {};
}

async function findAllMarkdownFiles(dir) {
  const results = [];
  if (!(await pathExists(dir))) {
    return results;
  }
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await findAllMarkdownFiles(fullPath)));
    } else if (entry.name.endsWith('.md')) {
      results.push(fullPath);
    }
  }
  return results;
}

async function getCascadedType(mdPath, indexCache) {
  let cur = path.dirname(path.resolve(mdPath));
  const resolvedContent = path.resolve(CONTENT);
  while (true) {
    if (!indexCache.has(cur)) {
      const idxPath = path.join(cur, '_index.md');
      let fm = null;
      if (await pathExists(idxPath)) {
        try {
          fm = parseFrontMatter(await fs.readFile(idxPath, 'utf8'));
        } catch {
          fm = null;
        }
      }
      indexCache.set(cur, fm);
    }
    const fm = indexCache.get(cur);
    if (fm && fm.cascade) {
      const cascade = fm.cascade;
      if (Array.isArray(cascade)) {
        for (const item of cascade) {
          if (item && typeof item === 'object' && item.type && !('_target' in item)) {
            return String(item.type).trim();
          }
        }
      } else if (typeof cascade === 'object' && cascade.type) {
        return String(cascade.type).trim();
      }
    }
    const parent = path.dirname(cur);
    if (cur === resolvedContent || parent === cur) {
      break;
    }
    cur = parent;
  }
  return null;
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

async function auditParamsLinks() {
  const paramsFile = path.join(ROOT, 'config/_default/params.toml');
  if (!(await pathExists(paramsFile))) {
    return ['missing config/_default/params.toml'];
  }
  const parsed = toml.parse(await fs.readFile(paramsFile, 'utf8'));
  const links = parsed && parsed.links && typeof parsed.links === 'object' ? parsed.links : {};
  return REQUIRED_SITE_LINKS.filter((k) => !String(links[k] || '').trim());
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

  const contributorsDir = path.join(CONTENT, 'contributors');
  const slugs = new Set();
  const titleToSlug = new Map();
  if (await pathExists(contributorsDir)) {
    const entries = await fs.readdir(contributorsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const idxPath = path.join(contributorsDir, entry.name, 'index.md');
      if (!(await pathExists(idxPath))) continue;
      slugs.add(entry.name);
      const fm = parseFrontMatter(await fs.readFile(idxPath, 'utf8'));
      const title = String(fm.title || '').trim();
      if (title) {
        titleToSlug.set(title.toLowerCase(), entry.name);
      }
    }
  }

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

  const mdFiles = (await findAllMarkdownFiles(CONTENT)).sort();
  const indexCache = new Map();
  const validPaths = new Set(['']);

  const malformedFrontmatter = [];
  const legacyEvents = [];
  const upcomingFlagEvents = [];
  const eventsMissingType = [];
  const deprecatedParams = [];
  const nameRefs = [];
  const unknownPeople = [];
  const brokenTags = [];
  const taxonomyErrors = [...layoutErrors];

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

    let expectedEventType = null;
    if (rel.startsWith('content/workshops/') && fileName !== '_index.md') {
      expectedEventType = 'workshops';
    } else if (rel.startsWith('content/neuromorphic-computing/student-talks/') && fileName !== '_index.md') {
      expectedEventType = 'student-talks';
    } else if (rel.startsWith('content/neuromorphic-computing/hacking-hours/') && fileName !== '_index.md') {
      expectedEventType = 'hacking-hours';
    }

    const rawType = fm.type ? String(fm.type).trim() : null;
    const effectiveType = rawType || (await getCascadedType(mdPath, indexCache));

    if (expectedEventType !== null) {
      if ('start_time' in fm && !('start_datetime' in fm)) {
        legacyEvents.push(rel);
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

    const recordPersonRef = (field, rawPerson) => {
      if (typeof rawPerson !== 'string') return;
      const clean = rawPerson.trim();
      if (!clean || slugs.has(clean)) return;
      if (titleToSlug.has(clean.toLowerCase())) {
        nameRefs.push([rel, field, clean, titleToSlug.get(clean.toLowerCase())]);
      } else {
        unknownPeople.push([rel, field, clean]);
      }
    };

    for (const field of ['author', 'maintainer', 'maintainers', 'program_lead']) {
      const val = fm[field];
      if (!val) continue;
      const vals = Array.isArray(val) ? val : [val];
      for (const person of vals) {
        recordPersonRef(field, person);
      }
    }

    if (Array.isArray(fm.production_credits)) {
      for (const entry of fm.production_credits) {
        if (entry && typeof entry === 'object' && entry.name) {
          recordPersonRef('production_credits', String(entry.name));
        }
      }
    }

    if (Array.isArray(fm.active_contributors)) {
      for (const block of fm.active_contributors) {
        if (!block || typeof block !== 'object') continue;
        if (Array.isArray(block.names)) {
          for (const person of block.names) {
            recordPersonRef('active_contributors.names', person);
          }
        }
        if (Array.isArray(block.roles)) {
          for (const roleEntry of block.roles) {
            if (roleEntry && typeof roleEntry === 'object' && roleEntry.name) {
              recordPersonRef('active_contributors.roles', String(roleEntry.name));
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

  const brokenDataLinks = await auditConfigAndDataLinks(validPaths);
  const missingSiteLinks = await auditParamsLinks();

  console.log(`Contributors indexed: ${slugs.size}`);
  console.log(`Software categories indexed: ${validSwCats.size}, software tools indexed: ${softwareSlugs.size}`);
  console.log(`Malformed front matter files: ${malformedFrontmatter.length}`);
  for (const [rel, msg] of malformedFrontmatter.slice(0, 10)) {
    console.log(`  - ${rel}: ${msg}`);
  }
  console.log(`Events missing start_datetime (legacy start_time): ${legacyEvents.length}`);
  for (const e of legacyEvents.slice(0, 10)) {
    console.log(`  - ${e}`);
  }
  console.log(`Events with obsolete 'upcoming' param: ${upcomingFlagEvents.length}`);
  for (const [e, v] of upcomingFlagEvents.slice(0, 10)) {
    console.log(`  - ${e}: upcoming=${v}`);
  }
  console.log(`Events with missing/mismatched 'type' param: ${eventsMissingType.length}`);
  for (const [rel, actual, expected] of eventsMissingType.slice(0, 10)) {
    console.log(`  - ${rel}: type=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
  }
  console.log(`Deprecated front-matter params: ${deprecatedParams.length}`);
  for (const [rel, msg] of deprecatedParams) {
    console.log(`  - ${rel}: ${msg}`);
  }
  console.log(`Taxonomy & hierarchy errors: ${taxonomyErrors.length}`);
  for (const [rel, msg] of taxonomyErrors.slice(0, 20)) {
    console.log(`  - ${rel}: ${msg}`);
  }
  console.log(`Person refs using display name instead of slug: ${nameRefs.length}`);
  console.log(`Person refs not matching any contributor: ${unknownPeople.length}`);
  console.log(`Broken cross-reference tags: ${brokenTags.length}`);
  for (const [rel, field, tag] of brokenTags) {
    console.log(`  - ${rel} [${field}]: ${JSON.stringify(tag)}`);
  }
  console.log(`Broken internal links in data/menus: ${brokenDataLinks.length}`);
  for (const [src, target] of brokenDataLinks) {
    console.log(`  - ${src}: ${JSON.stringify(target)}`);
  }
  console.log(`Missing required [params.links] keys: ${missingSiteLinks.length}`);
  for (const k of missingSiteLinks) {
    console.log(`  - ${k}`);
  }

  const hasStrictFailures =
    legacyEvents.length > 0 ||
    upcomingFlagEvents.length > 0 ||
    eventsMissingType.length > 0 ||
    deprecatedParams.length > 0 ||
    taxonomyErrors.length > 0 ||
    brokenTags.length > 0 ||
    brokenDataLinks.length > 0 ||
    missingSiteLinks.length > 0;

  if (malformedFrontmatter.length > 0 || (strict && hasStrictFailures)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Error executing content validation:', err);
  process.exit(1);
});
