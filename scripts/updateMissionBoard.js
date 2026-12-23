"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');
const { fetchGithubAPI } = require('./lib/utils');

const TOML_PATH = path.join(process.cwd(), 'data', 'community_projects.toml');
const OUTPUT_JSON_PATH = path.join(process.cwd(), 'data', 'fetched_issues.json');
const GITHUB_TOKEN = process.env.PAT_FOR_ISSUES || process.env.GITHUB_TOKEN;
const ALLOWED_TAGS = new Set(['good first issue', 'documentation', 'bug', 'enhancement', 'testing']);
const CONCURRENCY = 6;

async function runWithConcurrency(items, limit, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

async function updateMissionBoard() {
  if (!GITHUB_TOKEN) return console.error('ERROR: Missing Token. Exiting.');
  const data = toml.parse(await fs.readFile(TOML_PATH, 'utf8'));

  let existingData = {};
  try {
    existingData = JSON.parse(await fs.readFile(OUTPUT_JSON_PATH, 'utf8'));
  } catch (e) {}

  const projects = (data.projects || []).filter((p) => p && p.repo);
  const results = new Map();

  await runWithConcurrency(projects, CONCURRENCY, async (project) => {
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
      console.error(`Failed ${project.repo}:`, e.message);
      if (project.repo in existingData) {
        results.set(project.repo, existingData[project.repo]);
      }
    }
  });

  const fetchedData = {};
  for (const project of projects) {
    if (results.has(project.repo)) {
      fetchedData[project.repo] = results.get(project.repo);
    }
  }

  await fs.writeFile(OUTPUT_JSON_PATH, `${JSON.stringify(fetchedData, null, 2)}\n`);
  console.log('Mission board updated.');
}

updateMissionBoard().catch((e) => {
  console.error('Error updating mission board:', e);
  process.exit(0);
});
