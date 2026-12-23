"use strict";

const { stat, readdir, readFile } = require('fs/promises');
const { join, dirname, resolve } = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');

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

async function fetchGithubAPI(url, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'open-neuromorphic-site-bot',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`API fetch failed: ${response.status} ${response.statusText}`);
  }
  return response.json();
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
  const contributorsDir = join(contentRoot, 'contributors');
  if (await pathExists(contributorsDir)) {
    const entries = await readdir(contributorsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dirPath = join(contributorsDir, entry.name);
      const idxPath = join(dirPath, 'index.md');
      if (!(await pathExists(idxPath))) continue;
      const slug = entry.name;
      slugs.add(slug);
      let fm = {};
      try {
        fm = parseFrontMatter(await readFile(idxPath, 'utf8'));
      } catch {}
      const title = fm.title ? String(fm.title).trim() : '';
      const displayName = title || slug;
      const imagePath = fm.image ? join(dirPath, fm.image) : null;
      const info = { name: displayName, imagePath };
      byKey.set(slug.toLowerCase(), info);
      if (title) {
        const lowerTitle = title.toLowerCase();
        titleToSlug.set(lowerTitle, slug);
        byKey.set(lowerTitle, info);
      }
    }
  }
  return { slugs, titleToSlug, byKey };
}

module.exports = {
  pathExists,
  findFilesWithExt,
  findMarkdownFiles,
  fetchGithubAPI,
  parseFrontMatter,
  getCascadedType,
  loadContributors,
};
