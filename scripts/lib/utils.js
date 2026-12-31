"use strict";

const { stat, readdir, readFile } = require('fs/promises');
const { join, dirname, resolve, relative, sep } = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');

const HOST_ROLE_RE = /\b(co-?)?host\b/i;

const TZ_IANA_MAP = {
  UTC: 'UTC', GMT: 'Europe/London', BST: 'Europe/London',
  CET: 'Europe/Berlin', CEST: 'Europe/Berlin',
  EST: 'America/New_York', EDT: 'America/New_York',
  CST: 'America/Chicago', CDT: 'America/Chicago',
  MST: 'America/Denver', MDT: 'America/Denver',
  PST: 'America/Los_Angeles', PDT: 'America/Los_Angeles',
};

async function loadSchema(root) {
  const filePath = join(root, 'data', 'schema.toml');
  if (!(await pathExists(filePath))) return {};
  return toml.parse(await readFile(filePath, 'utf8'));
}

async function loadEventTypes(root) {
  const filePath = join(root, 'data', 'event-types.toml');
  const all = [];
  const leafEventTypes = [];
  const leafIds = new Set();
  if (await pathExists(filePath)) {
    const parsed = toml.parse(await readFile(filePath, 'utf8'));
    for (const et of parsed.event_types || []) {
      if (!et || !et.id || !et.section) continue;
      all.push(et);
      if (et.has_leaf_events !== false) {
        leafEventTypes.push(et);
        leafIds.add(et.id);
      }
    }
  }
  return { all, leafEventTypes, leafIds };
}

function extractPersonRefsFromFrontMatter(fm, { includeContributors = true } = {}) {
  const refs = [];
  if (!fm || typeof fm !== 'object') return refs;
  for (const field of ['author', 'maintainer', 'maintainers']) {
    const val = fm[field];
    if (!val) continue;
    for (const person of Array.isArray(val) ? val : [val]) {
      if (typeof person === 'string' && person.trim()) refs.push([field, person]);
    }
  }
  if (Array.isArray(fm.production_credits)) {
    for (const entry of fm.production_credits) {
      if (entry && typeof entry === 'object' && entry.name) {
        refs.push(['production_credits', String(entry.name)]);
      }
    }
  }
  if (includeContributors && Array.isArray(fm.contributors)) {
    for (const entry of fm.contributors) {
      if (entry && typeof entry === 'object') {
        const ref = entry.slug || entry.name;
        if (ref) refs.push(['contributors', String(ref)]);
      }
    }
  }
  return refs;
}

function toPosixRel(root, targetPath) {
  return relative(root, targetPath).split(sep).join('/');
}

async function pathExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function findFilesWithExt(dir, exts) {
  const results = [];
  if (!(await pathExists(dir))) {
    return results;
  }
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await findFilesWithExt(fullPath, exts)));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

async function findMarkdownFiles(dir) {
  let files = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await findMarkdownFiles(fullPath)));
      } else if (entry.name === 'index.md' || entry.name === '_index.md') {
        files.push(fullPath);
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(`Could not read directory ${dir}: ${error.message}`);
  }
  return files;
}

async function runWithConcurrency(items, limit, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) await worker(items[index++]);
  });
  await Promise.all(runners);
}

async function fetchGithubAPI(url, token, { maxRetries = 2 } = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'open-neuromorphic-site-bot',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
      if (res.ok) return res.json();
      if (res.status === 404) return null;
      const rl = res.status === 429 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0');
      if (rl) {
        const err = new Error(`GitHub API rate limited: ${res.status} ${res.statusText}`);
        err.isRateLimit = true; err.status = res.status; throw err;
      }
      if (res.status >= 500 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1))); continue;
      }
      const err = new Error(`API fetch failed: ${res.status} ${res.statusText}`);
      err.status = res.status; throw err;
    } catch (err) {
      if (err.isRateLimit || (err.status && err.status < 500) || attempt >= maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return null;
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

async function getCascadedType(mdPath, contentRoot, indexCache) {
  let cur = dirname(resolve(mdPath));
  const resolvedRoot = resolve(contentRoot);
  while (true) {
    if (!indexCache.has(cur)) {
      const idxPath = join(cur, '_index.md');
      let fm = null;
      if (await pathExists(idxPath)) {
        try {
          fm = parseFrontMatter(await readFile(idxPath, 'utf8'));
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
    const parent = dirname(cur);
    if (cur === resolvedRoot || parent === cur) {
      break;
    }
    cur = parent;
  }
  return null;
}

async function loadContributors(contentRoot) {
  const slugs = new Set();
  const titleToSlug = new Map();
  const byKey = new Map();
  const profiles = new Map();
  const contributorsDir = join(contentRoot, 'contributors');
  if (await pathExists(contributorsDir)) {
    const entries = (await readdir(contributorsDir, { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const dirPath = join(contributorsDir, entry.name);
      const idxPath = join(dirPath, 'index.md');
      if (!(await pathExists(idxPath))) continue;
      const slug = entry.name;
      slugs.add(slug);
      const rawText = await readFile(idxPath, 'utf8');
      let fm = {};
      try {
        fm = parseFrontMatter(rawText);
      } catch {}
      const title = fm.title ? String(fm.title).trim() : '';
      const displayName = title || slug;
      const imagePath = fm.image ? join(dirPath, fm.image) : null;
      const info = { name: displayName, imagePath };
      byKey.set(slug.toLowerCase(), info);
      profiles.set(slug, { slug, title: displayName, indexPath: idxPath, dir: dirPath, fm, rawText, imagePath });
      if (title) {
        const lowerTitle = title.toLowerCase();
        titleToSlug.set(lowerTitle, slug);
        byKey.set(lowerTitle, info);
      }
    }
  }
  return { slugs, titleToSlug, byKey, profiles };
}

function extractGithubRepoPath(urlStr) {
  if (!urlStr) return null;
  try {
    const parsed = new URL(String(urlStr).trim());
    if (parsed.hostname === 'github.com' || parsed.hostname === 'www.github.com') {
      const repoPath = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');
      if (repoPath.split('/').length === 2) return repoPath;
    }
  } catch {}
  return null;
}

async function loadOrganizations(root) {
  const slugs = new Set();
  const bySlug = new Map();
  const byName = new Map();
  const all = [];
  const filePath = join(root, 'data', 'organizations.toml');
  if (await pathExists(filePath)) {
    const parsed = toml.parse(await readFile(filePath, 'utf8'));
    for (const org of parsed.organizations || []) {
      if (!org || !org.slug || !org.name) continue;
      const slug = String(org.slug).trim();
      const name = String(org.name).trim();
      slugs.add(slug);
      bySlug.set(slug, org);
      byName.set(name.toLowerCase(), org);
      for (const alias of Array.isArray(org.aliases) ? org.aliases : []) {
        if (typeof alias === 'string' && alias.trim()) byName.set(alias.trim().toLowerCase(), org);
      }
      all.push(org);
    }
  }
  return { slugs, bySlug, byName, all };
}

async function loadSoftwareRepos(contentRoot) {
  const repos = new Map();
  const swDir = join(contentRoot, 'neuromorphic-computing', 'software');
  if (!(await pathExists(swDir))) return repos;
  for (const mdPath of await findMarkdownFiles(swDir)) {
    if (mdPath.endsWith('_index.md')) continue;
    try {
      const fm = parseFrontMatter(await readFile(mdPath, 'utf8'));
      if (fm.draft || !fm.source_code) continue;
      const repoPath = extractGithubRepoPath(fm.source_code);
      if (repoPath) repos.set(dirname(mdPath).split(sep).pop(), repoPath);
    } catch {}
  }
  return repos;
}

async function loadHardwareRepos(contentRoot) {
  const repos = new Map();
  const hwDir = join(contentRoot, 'neuromorphic-computing', 'hardware');
  if (!(await pathExists(hwDir))) return repos;
  for (const mdPath of await findMarkdownFiles(hwDir)) {
    if (mdPath.endsWith('_index.md')) continue;
    try {
      const fm = parseFrontMatter(await readFile(mdPath, 'utf8'));
      const prod = fm.product;
      if (fm.draft || !prod || prod.open_hardware !== true || !prod.repo_url) continue;
      const repoPath = extractGithubRepoPath(prod.repo_url);
      if (repoPath) repos.set(dirname(mdPath).split(sep).pop(), repoPath);
    } catch {}
  }
  return repos;
}

module.exports = {
  HOST_ROLE_RE,
  TZ_IANA_MAP,
  toPosixRel,
  pathExists,
  findFilesWithExt,
  findMarkdownFiles,
  fetchGithubAPI,
  runWithConcurrency,
  parseFrontMatter,
  getCascadedType,
  loadContributors,
  loadSchema,
  loadEventTypes,
  extractPersonRefsFromFrontMatter,
  extractGithubRepoPath,
  loadOrganizations,
  loadSoftwareRepos,
  loadHardwareRepos,
};
