"use strict";

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  isExcludedIssue,
  normalizeIssueTags,
  classifyIssueTier,
  cleanIssueSummary,
  scoreIssue,
  selectTopIssues,
  summarizeRepoIssues,
  extractRepoMeta,
  mergeMissionBoardProjects,
  resolveMissionBoardProjects,
  fetchOpenNonPrIssues,
} = require('../lib/missionBoard');
const { fetchRepoData } = require('../updateMissionBoard');

async function makeTempTree(files) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'onm-mb-test-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, 'utf8');
  }
  return dir;
}

describe('missionBoard registry resolution', () => {
  it('merges supporters.toml foundational partners with community_projects.toml overrides and exclusions', () => {
    const supporters = {
      foundational: [
        { slug: 'snntorch' },
        {
          slug: 'neuromorphic-intermediate-representation',
          hero_display: { slug: 'nirtorch', name: 'NIRTorch' },
        },
        { slug: 'snn-mlir' },
        { org_slug: 'uc-santa-cruz' },
      ],
    };
    const community = {
      projects: [
        {
          name: 'NIR',
          slug: 'neuromorphic-intermediate-representation',
          docs_url: 'https://neuroir.org/docs/',
        },
        { name: 'Norse', slug: 'norse' },
        {
          name: 'ONM Website',
          repo: 'open-neuromorphic/open-neuromorphic.github.io',
          badge_label: 'ONM Core',
        },
        { slug: 'snn-mlir', exclude: true },
      ],
    };
    const softwareRepos = new Map([
      ['snntorch', 'jeshraghian/snntorch'],
      ['neuromorphic-intermediate-representation', 'neuromorphs/NIR'],
      ['nirtorch', 'neuromorphs/NIRTorch'],
      ['snn-mlir', 'INTERA-GROUP/snn-mlir'],
      ['norse', 'norse/norse'],
    ]);

    const resolved = mergeMissionBoardProjects(supporters, community, softwareRepos);
    assert.deepEqual(
      resolved.map((p) => [p.slug || p.name, p.repo, p.is_collab_network]),
      [
        ['snntorch', 'jeshraghian/snntorch', true],
        ['neuromorphic-intermediate-representation', 'neuromorphs/NIR', true],
        ['nirtorch', 'neuromorphs/NIRTorch', true],
        ['norse', 'norse/norse', false],
        ['ONM Website', 'open-neuromorphic/open-neuromorphic.github.io', false],
      ]
    );
    const nir = resolved.find((p) => p.slug === 'neuromorphic-intermediate-representation');
    assert.equal(nir.name, 'NIR');
    assert.equal(nir.docs_url, 'https://neuroir.org/docs/');
    const onm = resolved.find((p) => p.name === 'ONM Website');
    assert.equal(onm.badge_label, 'ONM Core');
  });

  it('resolves repo registry from disk without tonic, NIRViz, or org-only entries', async () => {
    const dir = await makeTempTree({
      'data/supporters.toml': [
        '[[foundational]]',
        'slug = "aestream"',
        '[[foundational]]',
        'org_slug = "uc-santa-cruz"',
      ].join('\n'),
      'data/community_projects.toml': [
        '[[projects]]',
        'name = "ONM Website"',
        'repo = "open-neuromorphic/open-neuromorphic.github.io"',
      ].join('\n'),
      'content/neuromorphic-computing/software/data-tools/aestream/index.md': [
        '---',
        'title: "AEStream"',
        'source_code: "https://github.com/aestream/aestream"',
        'draft: false',
        '---',
      ].join('\n'),
    });

    try {
      const projects = await resolveMissionBoardProjects(dir);
      assert.equal(projects.length, 2);
      assert.equal(projects[0].repo, 'aestream/aestream');
      assert.equal(projects[0].is_collab_network, true);
      assert.equal(projects[1].repo, 'open-neuromorphic/open-neuromorphic.github.io');
      assert.equal(projects[1].is_collab_network, false);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }

    const repoRoot = path.resolve(__dirname, '..', '..');
    const repoProjects = await resolveMissionBoardProjects(repoRoot);
    const slugs = new Set(repoProjects.map((p) => p.slug).filter(Boolean));
    const repos = new Set(repoProjects.map((p) => p.repo.toLowerCase()));
    assert.ok(!slugs.has('tonic'));
    assert.ok(!repos.has('neuromorphs/tonic'));
    assert.ok(!repoProjects.some((p) => p.name === 'NIRViz'));
    assert.ok(slugs.has('aestream'));
    assert.ok(slugs.has('augur-rs'));
    assert.ok(slugs.has('brian'));
    assert.ok(slugs.has('snn-mlir'));
    assert.ok(slugs.has('nirtorch'));
    assert.ok(repos.has('open-neuromorphic/open-neuromorphic.github.io'));
  });
});

describe('missionBoard issue filtering, normalization, scoring, and pagination', () => {
  it('excludes pull requests, locked issues, excluded labels, and security notices like snntorch#507', () => {
    assert.equal(isExcludedIssue({ title: 'PR item', pull_request: { url: 'x' }, labels: [] }), true);
    assert.equal(isExcludedIssue({ title: 'Locked item', locked: true, labels: [] }), true);
    assert.equal(isExcludedIssue({
      number: 507,
      title: 'Security incident: malicious GitHub installer removed on 9 December 2026',
      labels: [],
    }), true);
    assert.equal(isExcludedIssue({ title: 'CVE-2026-12345 vulnerability', labels: [] }), true);
    assert.equal(isExcludedIssue({ title: 'Do not install v0.9.1', labels: [] }), true);
    assert.equal(isExcludedIssue({ title: 'Question: how to convert ANN?', labels: [] }), true);
    assert.equal(isExcludedIssue({ title: 'Stale task', labels: [{ name: 'Stale' }] }), true);
    assert.equal(isExcludedIssue({ title: 'Blocked task', labels: [{ name: 'in progress' }] }), true);
    assert.equal(isExcludedIssue({
      number: 495,
      title: 'NIR interoperability: saved graph containing AvgPool2d fails to reload',
      labels: [{ name: 'bug' }],
    }), false);
  });

  it('normalizes label aliases into canonical tags and classifies issue tiers', () => {
    const tags = normalizeIssueTags([
      { name: 'Good-First-Issue' },
      { name: 'Contributions Welcome' },
      { name: 'docs' },
      { name: 'bugfix' },
      { name: 'interoperability' },
      { name: 'test' },
      { name: 'beginner-friendly' },
      { name: 'unrelated-label' },
    ]);
    assert.deepEqual(tags, [
      'good first issue',
      'help wanted',
      'documentation',
      'bug',
      'enhancement',
      'testing',
    ]);
    assert.equal(classifyIssueTier(['good first issue', 'bug']), 'starter');
    assert.equal(classifyIssueTier(['help wanted', 'documentation']), 'help_wanted');
    assert.equal(classifyIssueTier(['bug']), 'recent');
  });

  it('cleans markdown noise into a 160-char summary while preserving code identifiers', () => {
    const rawBody = [
      '<!-- template comment -->',
      '### Describe the bug',
      'Setting `reset_delay=False` on a [NIR graph](https://neuroir.org) with `AvgPool2d` raises **KeyError**.',
      '',
      '![screenshot](https://example.com/img.png)',
      '### To Reproduce',
      '```python',
      'import snntorch',
      'raise KeyError("AvgPool2d")',
      '```',
      'See <b>docs</b> for details.',
    ].join('\n');

    const cleaned = cleanIssueSummary(rawBody, 160);
    assert.equal(
      cleaned,
      'Setting reset_delay=False on a NIR graph with AvgPool2d raises KeyError. See docs for details.'
    );
    assert.ok(!cleaned.includes('Describe the bug'));
    assert.ok(!cleaned.includes('import snntorch'));
    assert.ok(!cleaned.includes('template comment'));

    const longBody = 'This is a detailed issue description '.repeat(12);
    const truncated = cleanIssueSummary(longBody, 160);
    assert.ok(truncated.length <= 160);
    assert.ok(truncated.endsWith('...'));
  });

  it('scores starter unassigned fresh issues higher than old or assigned issues and selects top 5', () => {
    const now = new Date('2026-12-29T00:00:00Z');
    const starterFresh = {
      number: 10,
      title: 'Add AvgPool2d NIR roundtrip test',
      html_url: 'https://github.com/org/repo/issues/10',
      labels: [{ name: 'good-first-issue' }, { name: 'help-wanted' }, { name: 'test' }],
      created_at: '2026-12-20T00:00:00Z',
      updated_at: '2026-12-25T00:00:00Z',
      assignees: [],
      comments: 2,
      body: 'Add a unit test validating that AvgPool2d nodes roundtrip through NIR export and import without errors.',
    };
    const oldAssigned = {
      number: 2,
      title: 'Legacy refactor',
      html_url: 'https://github.com/org/repo/issues/2',
      labels: [{ name: 'enhancement' }],
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
      assignees: [{ login: 'dev' }],
      comments: 20,
      body: 'Short.',
    };

    const s1 = scoreIssue(starterFresh, now);
    const s2 = scoreIssue(oldAssigned, now);
    assert.equal(s1, 44 + 8 + 45 + 12 + 12 + 6 + 4);
    assert.equal(s2, 8 - 20 - 10 - 30 - 6);
    assert.ok(s1 > s2);

    const pool = [
      oldAssigned,
      starterFresh,
      ...Array.from({ length: 6 }, (_, idx) => ({
        number: 20 + idx,
        title: `Open task ${idx + 1}`,
        html_url: `https://github.com/org/repo/issues/${20 + idx}`,
        labels: [{ name: 'bug' }],
        created_at: '2026-11-15T00:00:00Z',
        updated_at: '2026-12-10T00:00:00Z',
        assignees: [],
        comments: 1,
        body: 'Clear reproducible issue description with enough context to get started quickly.',
      })),
    ];

    const summary = summarizeRepoIssues(pool, { limit: 5, now });
    assert.equal(summary.issues.length, 5);
    assert.equal(summary.issues[0].number, 10);
    assert.equal(summary.issues[0].tier, 'starter');
    assert.equal(summary.issues[0].unassigned, true);
    assert.equal(summary.gfi_count, 1);
    assert.equal(summary.hw_count, 1);
    assert.equal(selectTopIssues(pool, { limit: 3, now }).length, 3);
  });

  it('paginates past PR-heavy pages without starving open issues (brian2 regression)', async () => {
    const requestedUrls = [];
    const mockFetcher = async (url) => {
      requestedUrls.push(url);
      if (url.includes('page=1')) {
        return Array.from({ length: 50 }, (_, idx) => ({
          number: 2050 - idx,
          title: `PR #${2050 - idx}`,
          pull_request: { url: 'https://api.github.com/pulls/1' },
        }));
      }
      if (url.includes('page=2')) {
        return [
          { number: 1999, title: 'Locked issue', locked: true },
          { number: 1998, title: 'Real issue 1', html_url: 'https://github.com/brian-team/brian2/issues/1998', labels: [] },
          { number: 1997, title: 'Real issue 2', html_url: 'https://github.com/brian-team/brian2/issues/1997', labels: [] },
        ];
      }
      return [];
    };

    const issues = await fetchOpenNonPrIssues(
      'brian-team/brian2',
      'state=open&sort=created&direction=desc',
      'fake-token',
      { targetCount: 12, maxPages: 3, perPage: 50, fetcher: mockFetcher }
    );
    assert.equal(requestedUrls.length, 2);
    assert.deepEqual(issues.map((i) => i.number), [1998, 1997]);
  });

  it('clears issues when repository is archived or has_issues is false', async () => {
    const calls = [];
    const archivedFetcher = async (url) => {
      calls.push(url);
      return {
        stargazers_count: 120,
        open_issues_count: 15,
        language: 'Python',
        license: { spdx_id: 'NOASSERTION' },
        pushed_at: '2025-01-01T00:00:00Z',
        archived: true,
        has_issues: true,
        description: 'Archived tool',
        html_url: 'https://github.com/org/archived',
      };
    };

    const result = await fetchRepoData('org/archived', 'tok', { fetcher: archivedFetcher });
    assert.equal(calls.length, 1);
    assert.deepEqual(result.issues, []);
    assert.equal(result.meta.archived, true);
    assert.equal(result.meta.license, '');
    assert.equal(result.meta.stars, 120);

    const meta = extractRepoMeta({ stargazers_count: 42, license: { spdx_id: 'MIT' } }, 'org/tool');
    assert.equal(meta.license, 'MIT');
    assert.equal(meta.html_url, 'https://github.com/org/tool');
  });
});
