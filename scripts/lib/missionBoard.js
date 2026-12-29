"use strict";

const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');
const { pathExists, fetchGithubAPI, loadSoftwareRepos } = require('./utils');

const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const MAX_ISSUES_PER_REPO = 5;
const DAY_MS = 86400000;

const EXCLUDED_LABELS = new Set([
  'wontfix',
  'invalid',
  'duplicate',
  'question',
  'announcement',
  'security',
  'security advisory',
  'stale',
  'blocked',
  'in progress',
  'wip',
  'on hold',
  'meta',
  'pinned',
  'spam',
]);

const EXCLUDED_TITLE_RE = /\b(security incident|cve-\d+|malicious|phishing|spam|do not install)\b|^question:/i;

const CANONICAL_TAG_ORDER = [
  'good first issue',
  'help wanted',
  'documentation',
  'bug',
  'enhancement',
  'testing',
];

const ALLOWED_TAGS = new Set(CANONICAL_TAG_ORDER);
const ACTIONABLE_TAGS = new Set(['documentation', 'bug', 'enhancement', 'testing']);

const LABEL_ALIAS_GROUPS = {
  'good first issue': [
    'good first issue',
    'good-first-issue',
    'first-timers-only',
    'beginner',
    'beginner-friendly',
    'starter',
    'easy',
    'low-hanging-fruit',
  ],
  'help wanted': [
    'help wanted',
    'help-wanted',
    'contributions welcome',
    'contribution welcome',
    'pr welcome',
    'prs welcome',
    'up-for-grabs',
    'community',
  ],
  documentation: ['documentation', 'docs'],
  testing: ['testing', 'test'],
  bug: ['bug', 'bugfix'],
  enhancement: ['enhancement', 'feature', 'performance', 'interoperability', 'refactor', 'ci'],
};

const LABEL_ALIAS_MAP = new Map();
for (const [canonical, aliases] of Object.entries(LABEL_ALIAS_GROUPS)) {
  for (const alias of aliases) {
    LABEL_ALIAS_MAP.set(alias.toLowerCase(), canonical);
  }
}

const TEMPLATE_HEADING_RE = new RegExp(
  '^(?:'
  + 'describe the bug|bug description|description|summary|to reproduce|steps to reproduce|'
  + 'reproduction|repro|how to reproduce|minimal reproducible example|'
  + 'expected behavio(?:u)?r|actual behavio(?:u)?r|current behavio(?:u)?r|'
  + 'screenshots?|desktop|environment|system information|versions?|'
  + 'additional context|context|background|checklist|motivation|proposal|'
  + 'feature description|problem|solution|what happened|'
  + 'is your feature request related to a problem|'
  + "describe the solution you['\\u2019]d like|describe alternatives you['\\u2019]ve considered"
  + ')\\b',
  'i'
);

function extractLabelNames(labels) {
  if (!Array.isArray(labels)) return [];
  const names = [];
  for (const label of labels) {
    const raw = typeof label === 'string'
      ? label
      : (label && typeof label === 'object' && label.name ? String(label.name) : '');
    const clean = raw.trim().toLowerCase();
    if (clean) names.push(clean);
  }
  return names;
}

function isExcludedIssue(issue) {
  if (!issue || typeof issue !== 'object') return true;
  if (issue.pull_request) return true;
  if (issue.locked === true) return true;
  if (issue.state && String(issue.state).trim().toLowerCase() !== 'open') return true;
  const title = String(issue.title || '').trim();
  if (!title) return true;
  if (EXCLUDED_TITLE_RE.test(title)) return true;
  const rawLabels = extractLabelNames(issue.labels);
  return rawLabels.some((lbl) => EXCLUDED_LABELS.has(lbl));
}

function normalizeIssueTags(labels) {
  const matched = new Set();
  for (const raw of extractLabelNames(labels)) {
    const canonical = LABEL_ALIAS_MAP.get(raw);
    if (canonical) matched.add(canonical);
  }
  return CANONICAL_TAG_ORDER.filter((tag) => matched.has(tag));
}

function classifyIssueTier(tagsOrIssue) {
  const tags = Array.isArray(tagsOrIssue)
    ? tagsOrIssue
    : normalizeIssueTags(tagsOrIssue && tagsOrIssue.labels);
  const tagSet = new Set(tags);
  if (tagSet.has('good first issue')) return 'starter';
  if (tagSet.has('help wanted')) return 'help_wanted';
  return 'recent';
}

function cleanIssueSummary(body, maxLength = 160) {
  if (!body || typeof body !== 'string') return '';
  const stripped = body
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/```[\s\S]*$/g, ' ')
    .replace(/~~~[\s\S]*$/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ');

  const keptLines = [];
  for (const rawLine of stripped.split('\n')) {
    let line = rawLine.trim();
    if (!line || /^(?:[-*_]\s*){3,}$/.test(line)) continue;

    const mdHeading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (mdHeading) {
      const inner = mdHeading[1].replace(/[*`~]/g, '').trim();
      if (!inner || TEMPLATE_HEADING_RE.test(inner)) continue;
      line = inner;
    } else {
      const boldHeading = line.match(/^\*\*(.+?)\*\*:?$/);
      if (boldHeading && TEMPLATE_HEADING_RE.test(boldHeading[1].trim())) continue;
    }

    if (/^[-*+]\s+\[[ xX]\]\s+(?:i have\b|yes\b|no\b|searched\b)/i.test(line)) continue;

    line = line
      .replace(/^>+\s*/g, '')
      .replace(/^[-*+]\s+\[[ xX]\]\s+/g, '')
      .replace(/^(?:[-*+]|\d+[.)])\s+/g, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/(^|\s)__(.+?)__(?=\s|[.,;:!?)]|$)/g, '$1$2')
      .replace(/~~(.+?)~~/g, '$1')
      .replace(/(^|\s)\*([^*\s][^*]*?)\*(?=\s|[.,;:!?)]|$)/g, '$1$2')
      .replace(/(^|\s)_([^_\s][^_]*?)_(?=\s|[.,;:!?)]|$)/g, '$1$2')
      .replace(/`+/g, '')
      .trim();

    if (line) keptLines.push(line);
  }

  const text = keptLines.join(' ').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;

  const cut = text.slice(0, Math.max(1, maxLength - 3));
  const lastSpace = cut.lastIndexOf(' ');
  const trimmed = (lastSpace >= Math.floor(maxLength * 0.6) ? cut.slice(0, lastSpace) : cut)
    .replace(/[\s,.;:!?-]+$/, '');
  return `${trimmed}...`;
}

function isIssueUnassigned(issue) {
  if (!issue || typeof issue !== 'object') return true;
  if (typeof issue.unassigned === 'boolean') return issue.unassigned;
  if (Array.isArray(issue.assignees)) return issue.assignees.length === 0 && !issue.assignee;
  return !issue.assignee;
}

function scoreIssue(issue, now = new Date()) {
  if (!issue || typeof issue !== 'object') return -Infinity;
  const nowMs = now instanceof Date ? now.getTime() : (Date.parse(now) || Date.now());
  const tags = Array.isArray(issue.labels)
    ? normalizeIssueTags(issue.labels)
    : (Array.isArray(issue.tags) ? issue.tags : []);
  const tagSet = new Set(tags);

  let score = 0;
  if (tagSet.has('good first issue') && tagSet.has('help wanted')) score += 44;
  else if (tagSet.has('good first issue')) score += 36;
  else if (tagSet.has('help wanted')) score += 34;

  if (tags.some((tag) => ACTIONABLE_TAGS.has(tag))) score += 8;

  const createdMs = Date.parse(issue.created_at || '');
  const updatedMs = Date.parse(issue.updated_at || issue.created_at || '');
  const updatedAgeDays = Number.isFinite(updatedMs)
    ? Math.max(0, (nowMs - updatedMs) / DAY_MS)
    : Infinity;

  if (Number.isFinite(createdMs)) {
    const createdAgeDays = Math.max(0, (nowMs - createdMs) / DAY_MS);
    if (createdAgeDays <= 30) score += 45;
    else if (createdAgeDays <= 90) score += 28;
    else if (createdAgeDays <= 180) score += 12;
    else if (createdAgeDays > 730) score += (updatedAgeDays <= 180 ? -5 : -20);
  }

  if (Number.isFinite(updatedMs)) {
    if (updatedAgeDays <= 30) score += 12;
    else if (updatedAgeDays > 365) score -= 10;
  }

  score += isIssueUnassigned(issue) ? 12 : -30;

  const summary = typeof issue.summary === 'string'
    ? issue.summary
    : cleanIssueSummary(issue.body || '');
  if (summary.length >= 60) score += 6;

  const comments = Number(issue.comments) || 0;
  if (comments <= 5) score += 4;
  else if (comments > 15) score -= 6;

  return score;
}

function formatIssue(rawIssue) {
  const tags = normalizeIssueTags(rawIssue.labels);
  const createdAt = rawIssue.created_at ? String(rawIssue.created_at) : '';
  const updatedAt = rawIssue.updated_at ? String(rawIssue.updated_at) : createdAt;
  return {
    number: Number(rawIssue.number) || 0,
    title: String(rawIssue.title || '').trim(),
    url: String(rawIssue.html_url || rawIssue.url || '').trim(),
    tags,
    tier: classifyIssueTier(tags),
    created_at: createdAt,
    updated_at: updatedAt,
    comments: Number(rawIssue.comments) || 0,
    unassigned: isIssueUnassigned(rawIssue),
    summary: cleanIssueSummary(rawIssue.body || '', 160),
  };
}

function summarizeRepoIssues(rawIssues, { limit = MAX_ISSUES_PER_REPO, now = new Date() } = {}) {
  const byNumber = new Map();
  for (const raw of rawIssues || []) {
    if (isExcludedIssue(raw)) continue;
    const key = raw.number != null ? Number(raw.number) : String(raw.html_url || raw.url || raw.title);
    if (!byNumber.has(key)) byNumber.set(key, raw);
  }

  let gfiCount = 0;
  let hwCount = 0;
  const scored = [];
  for (const raw of byNumber.values()) {
    const formatted = formatIssue(raw);
    const tagSet = new Set(formatted.tags);
    if (tagSet.has('good first issue')) gfiCount += 1;
    if (tagSet.has('help wanted')) hwCount += 1;
    scored.push({
      formatted,
      score: scoreIssue(formatted, now),
      updatedMs: Date.parse(formatted.updated_at || '') || 0,
      createdMs: Date.parse(formatted.created_at || '') || 0,
    });
  }

  scored.sort((a, b) => (
    b.score - a.score
    || b.updatedMs - a.updatedMs
    || b.createdMs - a.createdMs
    || b.formatted.number - a.formatted.number
  ));

  return {
    issues: scored.slice(0, limit).map((item) => item.formatted),
    gfi_count: gfiCount,
    hw_count: hwCount,
  };
}

function selectTopIssues(rawIssues, opts = {}) {
  return summarizeRepoIssues(rawIssues, opts).issues;
}

function extractRepoMeta(meta, repo, { gfiCount = 0, hwCount = 0 } = {}) {
  const spdx = meta && meta.license && meta.license.spdx_id
    ? String(meta.license.spdx_id).trim()
    : '';
  return {
    stars: Number(meta && meta.stargazers_count) || 0,
    open_issues_count: Number(meta && meta.open_issues_count) || 0,
    language: meta && meta.language ? String(meta.language).trim() : '',
    license: spdx && spdx !== 'NOASSERTION' ? spdx : '',
    pushed_at: meta && meta.pushed_at ? String(meta.pushed_at) : '',
    archived: Boolean(meta && meta.archived),
    has_issues: meta ? meta.has_issues !== false : true,
    description: meta && meta.description ? String(meta.description).trim() : '',
    html_url: (meta && meta.html_url) ? String(meta.html_url) : `https://github.com/${repo}`,
    gfi_count: Number(gfiCount) || 0,
    hw_count: Number(hwCount) || 0,
  };
}

function cleanStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function mergeMissionBoardProjects(supportersData, communityData, softwareRepos) {
  const repoMap = softwareRepos instanceof Map
    ? softwareRepos
    : new Map(Object.entries(softwareRepos || {}));
  const repoByLowerSlug = new Map();
  for (const [slug, repo] of repoMap.entries()) {
    repoByLowerSlug.set(String(slug).toLowerCase(), repo);
  }

  const excludedSlugs = new Set();
  const excludedRepos = new Set();
  for (const proj of (communityData && communityData.projects) || []) {
    if (!proj || typeof proj !== 'object' || proj.exclude !== true) continue;
    const slug = cleanStr(proj.slug);
    const repo = cleanStr(proj.repo).replace(/^\/+|\/+$/g, '');
    if (slug) {
      excludedSlugs.add(slug.toLowerCase());
      const mappedRepo = repoMap.get(slug) || repoByLowerSlug.get(slug.toLowerCase());
      if (mappedRepo) excludedRepos.add(mappedRepo.toLowerCase());
    }
    if (repo) excludedRepos.add(repo.toLowerCase());
  }

  const ordered = [];
  const bySlug = new Map();
  const byRepo = new Map();

  const upsert = (raw, { isCollabNetwork }) => {
    if (!raw || typeof raw !== 'object') return;
    const slug = cleanStr(raw.slug);
    const slugKey = slug.toLowerCase();
    const explicitRepo = cleanStr(raw.repo).replace(/^\/+|\/+$/g, '');
    const resolvedRepo = explicitRepo
      || (slug ? (repoMap.get(slug) || repoByLowerSlug.get(slugKey) || '') : '');
    const repoKey = resolvedRepo.toLowerCase();

    if ((slugKey && excludedSlugs.has(slugKey)) || (repoKey && excludedRepos.has(repoKey))) {
      return;
    }
    if (!resolvedRepo) return;

    const existing = (slugKey && bySlug.get(slugKey)) || byRepo.get(repoKey) || null;
    if (existing) {
      if (cleanStr(raw.name)) existing.name = cleanStr(raw.name);
      if (slug && !existing.slug) existing.slug = slug;
      if (explicitRepo) existing.repo = explicitRepo;
      for (const field of ['description', 'docs_url', 'sponsor_url', 'contributing_url', 'badge_label']) {
        if (cleanStr(raw[field])) existing[field] = cleanStr(raw[field]);
      }
      existing.is_collab_network = existing.is_collab_network || Boolean(isCollabNetwork);
      if (existing.slug) bySlug.set(existing.slug.toLowerCase(), existing);
      byRepo.set(existing.repo.toLowerCase(), existing);
      return;
    }

    const entry = {
      name: cleanStr(raw.name),
      slug,
      repo: resolvedRepo,
      description: cleanStr(raw.description),
      docs_url: cleanStr(raw.docs_url),
      sponsor_url: cleanStr(raw.sponsor_url),
      contributing_url: cleanStr(raw.contributing_url),
      badge_label: cleanStr(raw.badge_label),
      is_collab_network: Boolean(isCollabNetwork),
    };
    ordered.push(entry);
    if (slugKey) bySlug.set(slugKey, entry);
    byRepo.set(repoKey, entry);
  };

  for (const item of (supportersData && supportersData.foundational) || []) {
    if (!item || typeof item !== 'object') continue;
    if (cleanStr(item.slug)) {
      upsert({ slug: item.slug, name: item.name || '' }, { isCollabNetwork: true });
    }
    if (item.hero_display && typeof item.hero_display === 'object' && cleanStr(item.hero_display.slug)) {
      upsert(
        { slug: item.hero_display.slug, name: item.hero_display.name || '' },
        { isCollabNetwork: true }
      );
    }
  }

  for (const proj of (communityData && communityData.projects) || []) {
    if (!proj || typeof proj !== 'object' || proj.exclude === true) continue;
    upsert(proj, { isCollabNetwork: false });
  }

  return ordered;
}

async function resolveMissionBoardProjects(root = process.cwd()) {
  const supportersPath = path.join(root, 'data', 'supporters.toml');
  const communityPath = path.join(root, 'data', 'community_projects.toml');
  const supportersData = (await pathExists(supportersPath))
    ? toml.parse(await fs.readFile(supportersPath, 'utf8'))
    : {};
  const communityData = (await pathExists(communityPath))
    ? toml.parse(await fs.readFile(communityPath, 'utf8'))
    : {};
  const softwareRepos = await loadSoftwareRepos(path.join(root, 'content'));
  return mergeMissionBoardProjects(supportersData, communityData, softwareRepos);
}

async function fetchOpenNonPrIssues(
  repo,
  queryParams,
  token,
  { targetCount = 10, maxPages = 3, perPage = 50, fetcher = fetchGithubAPI } = {}
) {
  const collected = [];
  const cleanQuery = String(queryParams || '').replace(/^\?+/, '').replace(/&+$/, '');
  const sep = cleanQuery ? '&' : '';

  for (let page = 1; page <= maxPages; page += 1) {
    const url = `https://api.github.com/repos/${repo}/issues?${cleanQuery}${sep}per_page=${perPage}&page=${page}`;
    const batch = await fetcher(url, token);
    if (!Array.isArray(batch) || batch.length === 0) break;

    for (const item of batch) {
      if (item && !item.pull_request && item.locked !== true) {
        collected.push(item);
      }
    }

    if (collected.length >= targetCount || batch.length < perPage) break;
  }

  return collected;
}

module.exports = {
  GITHUB_REPO_RE,
  MAX_ISSUES_PER_REPO,
  EXCLUDED_LABELS,
  EXCLUDED_TITLE_RE,
  CANONICAL_TAG_ORDER,
  ALLOWED_TAGS,
  ACTIONABLE_TAGS,
  LABEL_ALIAS_MAP,
  extractLabelNames,
  isExcludedIssue,
  normalizeIssueTags,
  classifyIssueTier,
  cleanIssueSummary,
  isIssueUnassigned,
  scoreIssue,
  formatIssue,
  summarizeRepoIssues,
  selectTopIssues,
  extractRepoMeta,
  mergeMissionBoardProjects,
  resolveMissionBoardProjects,
  fetchOpenNonPrIssues,
};
