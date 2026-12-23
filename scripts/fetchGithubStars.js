"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const {
  findMarkdownFiles,
  fetchGithubAPI,
  parseFrontMatter,
  runWithConcurrency,
} = require('./lib/utils');

const CONTENT_DIR = path.join(process.cwd(), 'content', 'neuromorphic-computing', 'software');
const DATA_FILE = path.join(process.cwd(), 'data', 'github_stars.json');
const CONCURRENCY = 6;

async function fetchStars() {
  console.log('Fetching GitHub stars...');
  const softwareDirs = (await fs.readdir(CONTENT_DIR, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => path.join(CONTENT_DIR, d.name));

  const allSoftwareFiles = [];
  for (const dir of softwareDirs) allSoftwareFiles.push(...(await findMarkdownFiles(dir)));

  const repoMap = new Map();
  for (const file of allSoftwareFiles) {
    try {
      const fm = parseFrontMatter(await fs.readFile(file, 'utf8'));
      if (fm.draft || !fm.source_code) continue;
      const parsedUrl = new URL(fm.source_code);
      if (parsedUrl.hostname === 'github.com' || parsedUrl.hostname === 'www.github.com') {
        const repoPath = parsedUrl.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');
        if (repoPath.split('/').length === 2) {
          repoMap.set(repoPath.toLowerCase(), repoPath);
        }
      }
    } catch (e) {
      console.warn(`Warning: failed parsing source_code in ${file}: ${e.message}`);
    }
  }

  const starsData = new Map();
  const token = process.env.GITHUB_TOKEN || process.env.PAT_FOR_ISSUES;
  const repoEntries = Array.from(repoMap.values());
  let rateLimited = false;

  await runWithConcurrency(repoEntries, CONCURRENCY, async (repoPath) => {
    if (rateLimited) return;
    try {
      const data = await fetchGithubAPI(`https://api.github.com/repos/${repoPath}`, token);
      if (data && data.stargazers_count !== undefined) {
        starsData.set(repoPath.toLowerCase(), [repoPath, data.stargazers_count]);
        console.log(`- Fetched ${data.stargazers_count} stars for ${repoPath}`);
      }
    } catch (e) {
      if (e.isRateLimit) {
        rateLimited = true;
        console.warn('Warning: GitHub rate limit reached; keeping cached counts for remaining repos.');
      } else {
        console.warn(`Warning: failed fetching stars for ${repoPath}: ${e.message}`);
      }
    }
  });

  let existingData = {};
  try { existingData = JSON.parse(await fs.readFile(DATA_FILE, 'utf8')); } catch {}

  const merged = new Map();
  for (const [k, v] of Object.entries(existingData)) {
    const lowerKey = k.toLowerCase();
    if (repoMap.has(lowerKey)) {
      merged.set(lowerKey, [repoMap.get(lowerKey), v]);
    }
  }
  for (const [lowerKey, pair] of starsData.entries()) {
    merged.set(lowerKey, pair);
  }

  const sortedObj = {};
  for (const [, [k, v]] of Array.from(merged.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    sortedObj[k] = v;
  }

  await fs.writeFile(DATA_FILE, `${JSON.stringify(sortedObj, null, 2)}\n`);
  console.log(`Saved ${Object.keys(sortedObj).length} entries to ${DATA_FILE}`);
}

fetchStars().catch((err) => {
  console.error('Error fetching GitHub stars:', err);
  process.exit(1);
});
