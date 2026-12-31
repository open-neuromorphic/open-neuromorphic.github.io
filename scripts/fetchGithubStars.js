"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const {
  fetchGithubAPI,
  runWithConcurrency,
  loadSoftwareRepos,
  loadHardwareRepos,
} = require('./lib/utils');

const CONTENT_ROOT = path.join(process.cwd(), 'content');
const DATA_FILE = path.join(process.cwd(), 'data', 'github_stars.json');
const CONCURRENCY = 6;

async function fetchStars() {
  console.log('Fetching GitHub stars...');
  const [softwareRepos, hardwareRepos] = await Promise.all([
    loadSoftwareRepos(CONTENT_ROOT),
    loadHardwareRepos(CONTENT_ROOT),
  ]);
  const repoMap = new Map();
  for (const repoPath of softwareRepos.values()) {
    repoMap.set(repoPath.toLowerCase(), repoPath);
  }
  for (const repoPath of hardwareRepos.values()) {
    if (!repoMap.has(repoPath.toLowerCase())) {
      repoMap.set(repoPath.toLowerCase(), repoPath);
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
