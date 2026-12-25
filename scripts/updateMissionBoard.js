"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');
const { fetchGithubAPI, runWithConcurrency, loadSoftwareRepos } = require('./lib/utils');

const ROOT = process.cwd();
const TOML_PATH = path.join(ROOT, 'data', 'community_projects.toml');
const OUTPUT_JSON_PATH = path.join(ROOT, 'data', 'fetched_issues.json');
const GITHUB_TOKEN = process.env.PAT_FOR_ISSUES || process.env.GITHUB_TOKEN;
const ALLOWED_TAGS = new Set(['good first issue', 'documentation', 'bug', 'enhancement', 'testing']);
const CONCURRENCY = 6;

async function updateMissionBoard() {
  if (!GITHUB_TOKEN) {
    console.warn('Warning: Missing GITHUB_TOKEN / PAT_FOR_ISSUES; skipping mission board refresh.');
    return;
  }
  const data = toml.parse(await fs.readFile(TOML_PATH, 'utf8'));
  const softwareRepos = await loadSoftwareRepos(path.join(ROOT, 'content'));

  let existingData = {};
  try {
    existingData = JSON.parse(await fs.readFile(OUTPUT_JSON_PATH, 'utf8'));
  } catch {}
  const existingByLower = new Map(Object.entries(existingData).map(([k, v]) => [k.toLowerCase(), v]));

  const projects = (data.projects || [])
    .map((p) => {
      if (!p) return null;
      const repo = p.repo || (p.slug ? softwareRepos.get(p.slug) : null);
      return repo ? { ...p, repo } : null;
    })
    .filter(Boolean);

  const results = new Map();
  let rateLimited = false;

  await runWithConcurrency(projects, CONCURRENCY, async (project) => {
    const cached = existingByLower.get(project.repo.toLowerCase());
    if (rateLimited) {
      if (cached) results.set(project.repo, cached);
      return;
    }
    console.log(`- Fetching issues for ${project.repo}...`);
    try {
      let issues = await fetchGithubAPI(
        `https://api.github.com/repos/${project.repo}/issues?state=open&sort=created&direction=desc&per_page=15&labels=help%20wanted`,
        GITHUB_TOKEN
      );
      let filtered = (issues || []).filter((i) => !i.pull_request);
      if (filtered.length === 0) {
        issues = await fetchGithubAPI(
          `https://api.github.com/repos/${project.repo}/issues?state=open&sort=created&direction=desc&per_page=15`,
          GITHUB_TOKEN
        );
        filtered = (issues || []).filter((i) => !i.pull_request);
      }
      results.set(project.repo, filtered.slice(0, 3).map((i) => ({
        title: i.title,
        url: i.html_url,
        tags: i.labels.map((l) => l.name.toLowerCase()).filter((n) => ALLOWED_TAGS.has(n)),
      })));
    } catch (e) {
      if (e.isRateLimit) {
        rateLimited = true;
        console.warn(`Rate limit reached on ${project.repo}; preserving cached issues for remaining repos.`);
      } else {
        console.error(`Failed ${project.repo}:`, e.message);
      }
      if (cached) results.set(project.repo, cached);
    }
  });

  const fetchedData = {};
  for (const project of projects) {
    if (results.has(project.repo)) fetchedData[project.repo] = results.get(project.repo);
  }

  await fs.writeFile(OUTPUT_JSON_PATH, `${JSON.stringify(fetchedData, null, 2)}\n`);
  console.log('Mission board updated.');
}

updateMissionBoard().catch((e) => {
  console.error('Error updating mission board:', e);
  process.exit(1);
});
