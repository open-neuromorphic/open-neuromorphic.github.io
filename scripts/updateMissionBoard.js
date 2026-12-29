"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const { fetchGithubAPI, runWithConcurrency } = require('./lib/utils');
const {
  MAX_ISSUES_PER_REPO,
  resolveMissionBoardProjects,
  fetchOpenNonPrIssues,
  summarizeRepoIssues,
  extractRepoMeta,
} = require('./lib/missionBoard');

const ROOT = process.cwd();
const GITHUB_TOKEN = process.env.PAT_FOR_ISSUES || process.env.GITHUB_TOKEN;
const CONCURRENCY = 6;

const ISSUE_QUERIES = [
  {
    query: 'state=open&labels=good%20first%20issue&sort=updated&direction=desc',
    targetCount: 8,
    maxPages: 2,
  },
  {
    query: 'state=open&labels=help%20wanted&sort=updated&direction=desc',
    targetCount: 8,
    maxPages: 2,
  },
  {
    query: 'state=open&sort=created&direction=desc',
    targetCount: 12,
    maxPages: 3,
  },
];

async function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

async function fetchRepoData(repo, token, { fetcher = fetchGithubAPI, now = new Date() } = {}) {
  const rawMeta = await fetcher(`https://api.github.com/repos/${repo}`, token);
  if (!rawMeta) return null;

  if (rawMeta.archived === true || rawMeta.has_issues === false) {
    return {
      issues: [],
      meta: extractRepoMeta(rawMeta, repo, { gfiCount: 0, hwCount: 0 }),
    };
  }

  const byNumber = new Map();
  for (const cfg of ISSUE_QUERIES) {
    const batch = await fetchOpenNonPrIssues(repo, cfg.query, token, {
      targetCount: cfg.targetCount,
      maxPages: cfg.maxPages,
      perPage: 50,
      fetcher,
    });
    for (const item of batch) {
      if (item && item.number != null && !byNumber.has(item.number)) {
        byNumber.set(item.number, item);
      }
    }
  }

  const summary = summarizeRepoIssues(Array.from(byNumber.values()), {
    limit: MAX_ISSUES_PER_REPO,
    now,
  });

  return {
    issues: summary.issues,
    meta: extractRepoMeta(rawMeta, repo, {
      gfiCount: summary.gfi_count,
      hwCount: summary.hw_count,
    }),
  };
}

async function updateMissionBoard({ root = ROOT, token = GITHUB_TOKEN } = {}) {
  if (!token) {
    console.warn('Warning: Missing GITHUB_TOKEN / PAT_FOR_ISSUES; skipping mission board refresh.');
    return;
  }

  const issuesPath = path.join(root, 'data', 'fetched_issues.json');
  const metaPath = path.join(root, 'data', 'fetched_repo_meta.json');
  const projects = await resolveMissionBoardProjects(root);

  const existingIssues = await readJsonSafe(issuesPath, {});
  const existingIssuesByLower = new Map(
    Object.entries(existingIssues || {}).map(([k, v]) => [k.toLowerCase(), v])
  );
  const existingMetaPayload = await readJsonSafe(metaPath, {});
  const existingMetaByLower = new Map(
    Object.entries((existingMetaPayload && existingMetaPayload.repos) || {})
      .map(([k, v]) => [k.toLowerCase(), v])
  );

  const issueResults = new Map();
  const metaResults = new Map();
  const now = new Date();
  let rateLimited = false;

  await runWithConcurrency(projects, CONCURRENCY, async (project) => {
    const repoKey = project.repo.toLowerCase();
    const cachedIssues = existingIssuesByLower.get(repoKey);
    const cachedMeta = existingMetaByLower.get(repoKey);

    if (rateLimited) {
      if (cachedIssues !== undefined) issueResults.set(project.repo, cachedIssues);
      if (cachedMeta !== undefined) metaResults.set(project.repo, cachedMeta);
      return;
    }

    console.log(`- Fetching metadata and issues for ${project.repo}...`);
    try {
      const result = await fetchRepoData(project.repo, token, { now });
      if (!result) {
        console.warn(`Warning: repository not found or inaccessible: ${project.repo}`);
        if (cachedIssues !== undefined) issueResults.set(project.repo, cachedIssues);
        if (cachedMeta !== undefined) metaResults.set(project.repo, cachedMeta);
        return;
      }
      issueResults.set(project.repo, result.issues);
      metaResults.set(project.repo, result.meta);
    } catch (err) {
      if (err.isRateLimit) {
        rateLimited = true;
        console.warn(`Rate limit reached on ${project.repo}; preserving cached data for remaining repos.`);
      } else {
        console.error(`Failed ${project.repo}:`, err.message);
      }
      if (cachedIssues !== undefined) issueResults.set(project.repo, cachedIssues);
      if (cachedMeta !== undefined) metaResults.set(project.repo, cachedMeta);
    }
  });

  const fetchedData = {};
  const reposMeta = {};
  for (const project of projects) {
    if (issueResults.has(project.repo)) fetchedData[project.repo] = issueResults.get(project.repo);
    if (metaResults.has(project.repo)) reposMeta[project.repo] = metaResults.get(project.repo);
  }

  const metaPayload = {
    generated_at: now.toISOString(),
    repos: reposMeta,
  };

  await fs.mkdir(path.dirname(issuesPath), { recursive: true });
  await fs.writeFile(issuesPath, `${JSON.stringify(fetchedData, null, 2)}\n`);
  await fs.writeFile(metaPath, `${JSON.stringify(metaPayload, null, 2)}\n`);
  console.log(`Mission board updated (${Object.keys(fetchedData).length} repos).`);
}

if (require.main === module) {
  updateMissionBoard().catch((e) => {
    console.error('Error updating mission board:', e);
    process.exit(1);
  });
}

module.exports = { fetchRepoData, updateMissionBoard };
