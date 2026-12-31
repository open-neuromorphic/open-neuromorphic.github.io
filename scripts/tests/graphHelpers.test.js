"use strict";

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { loadHardwareRepos } = require('../lib/utils');
const {
  urlize,
  formatTopic,
  parseDate,
  formatTenure,
  normalizeRoleEntry,
  parseRepoInfo,
  computeInitiativeStatus,
  classifyDeliverable,
} = require('../lib/graphHelpers');
const { resolveBuildNow } = require('../buildSiteGraph');

describe('graphHelpers pure utilities', () => {
  it('urlizes accents and punctuation consistently', () => {
    assert.equal(urlize('Petruț Bogdan'), 'petrut-bogdan');
    assert.equal(urlize('Hosted & Crew'), 'hosted-crew');
    assert.equal(urlize('  C++ / SNN  '), 'c-snn');
  });

  it('formats known acronyms and title-cases topics', () => {
    assert.equal(formatTopic('snn'), 'SNN');
    assert.equal(formatTopic('algorithms-learning'), 'Algorithms & Learning');
    assert.equal(formatTopic('computer-vision'), 'Computer Vision');
    assert.equal(formatTopic('EdgeAI'), 'EdgeAI');
  });

  it('parses Date objects and ISO strings deterministically', () => {
    const d1 = parseDate('2026-02-08');
    assert.deepEqual({ year: d1.year, month: d1.month, day: d1.day, iso: d1.iso }, {
      year: 2026, month: 2, day: 8, iso: '2026-02-08',
    });
    const d2 = parseDate(new Date('2025-10-20T00:00:00Z'));
    assert.equal(d2.iso, '2025-10-20');
    assert.equal(parseDate(''), null);
    assert.equal(parseDate('not-a-date'), null);
  });

  it('formats tenures across active, bounded, and full-year spans', () => {
    assert.equal(formatTenure({ since: '2026-01-01', active: true }), 'Since 2026');
    assert.equal(formatTenure({ since: '2026-02-08', active: true }), 'Since Feb 2026');
    assert.equal(formatTenure({ since: '2025-05-18', until: '2026-02-08', active: false }), 'May 2025 – Feb 2026');
    assert.equal(formatTenure({ since: '2024-01-01', until: '2024-12-31', active: false }), '2024');
    assert.equal(formatTenure({ active: true, isStewardship: true }), 'Ongoing');
  });

  it('normalizes role entries and clamps untilYear >= sinceYear', () => {
    const rec = normalizeRoleEntry(
      { slug: 'jane-doe', role: 'Lead', since: '2025-03-01', active: true },
      { defaultRole: 'Contributor', defaultYear: 2024, nowYear: 2026 }
    );
    assert.equal(rec.ref, 'jane-doe');
    assert.deepEqual(rec.years, ['2025', '2026']);
    assert.equal(rec.span, 'Since Mar 2025');
    assert.equal(rec.is_active, true);
  });

  it('parses GitHub/GitLab repo URLs and falls back to front-matter stars', () => {
    const stars = new Map([['org/repo', 420]]);
    const gh = parseRepoInfo('https://github.com/Org/Repo.git', null, stars);
    assert.equal(gh.is_github, true);
    assert.equal(gh.stars, 420);
    assert.equal(gh.has_stars, true);

    const gl = parseRepoInfo('https://gitlab.com/team/tool/', 15, stars);
    assert.equal(gl.is_gitlab, true);
    assert.equal(gl.repo_path, 'team/tool');
    assert.equal(gl.stars, 15);
    assert.equal(gl.has_stars, true);
  });

  it('computes initiative states for active, paused, completed, and governance_source', () => {
    const governance = {
      core_leadership_team: [{ slug: 'alice', role: 'Governance Chair', since: '2026-02-08' }],
      past_leadership_terms: [{ since: '2025-05-18', until: '2026-02-08', officers: [{ slug: 'bob', role: 'Chair' }] }],
    };
    const nowMs = Date.UTC(2026, 6, 1);
    const govStatus = computeInitiativeStatus(
      { date: parseDate('2026-02-14'), fm: { status: 'active', governance_source: 'core_leadership_team' } },
      governance, 2026, nowMs
    );
    assert.equal(govStatus.state, 'active');
    assert.deepEqual(govStatus.display_people, ['alice']);
    assert.equal(govStatus.active_entries.length, 1);
    assert.equal(govStatus.past_entries.length, 1);

    const paused = computeInitiativeStatus(
      { date: parseDate('2024-01-01'), fm: { status: 'paused', last_active_year: 2025, contributors: [{ slug: 'c', role: 'Host', active: false }] } },
      {}, 2026, nowMs
    );
    assert.equal(paused.state, 'paused');
    assert.equal(paused.badge, 'Last Active · 2025');
    assert.equal(paused.badge_tone, 'slate');

    const foundational = computeInitiativeStatus(
      { date: parseDate('2023-01-01'), fm: { status: 'foundational', contributors: [{ slug: 'f', role: 'Founder', active: false }] } },
      {}, 2026, nowMs
    );
    assert.equal(foundational.state, 'foundational');
    assert.equal(foundational.is_ended, true);
    assert.equal(foundational.badge, 'Foundational · 2023');
    assert.equal(foundational.badge_tone, 'amber');
  });

  it('classifies events and schema content types', () => {
    const evMap = new Map([['workshops', { id: 'workshops', label: 'Workshops', singular_label: 'Workshop' }]]);
    const leafIds = new Set(['workshops']);
    const ct = [
      { id: 'blog', match: 'section', singular: 'Blog Post', plural: 'Blog Posts', deliverable: true },
      { id: 'about', match: 'section', singular: 'About', plural: 'About', deliverable: false },
    ];
    assert.equal(classifyDeliverable({ type: 'workshops', section: 'workshops' }, evMap, leafIds, ct).singular, 'Workshop');
    assert.equal(classifyDeliverable({ type: 'blog', section: 'blog' }, evMap, leafIds, ct).plural, 'Blog Posts');
    assert.equal(classifyDeliverable({ type: 'about', section: 'about' }, evMap, leafIds, ct), null);
  });

  it('resolves deterministic build clock from CLI flag, env, and SOURCE_DATE_EPOCH', () => {
    assert.equal(resolveBuildNow(['--date', '2026-06-15'], {}).toISOString().slice(0, 10), '2026-06-15');
    assert.equal(resolveBuildNow([], { SITE_GRAPH_DATE: '2026-03-01' }).toISOString().slice(0, 10), '2026-03-01');
    assert.equal(resolveBuildNow([], { SOURCE_DATE_EPOCH: '1767225600' }).getUTCFullYear(), 2026);
  });

  it('loads GitHub repos only for published open hardware entries', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'onm-hw-repos-'));
    try {
      const hwRoot = path.join(tmp, 'neuromorphic-computing', 'hardware');
      const write = async (slug, fm) => {
        const dir = path.join(hwRoot, slug);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, 'index.md'), `---\n${fm}\n---\n`);
      };
      await write('open-gh', 'product:\n  open_hardware: true\n  repo_url: https://github.com/org/open-hw.git');
      await write('open-gl', 'product:\n  open_hardware: true\n  repo_url: https://gitlab.univ-lille.fr/bioinsp/ModNEF');
      await write('closed-gh', 'product:\n  open_hardware: false\n  repo_url: https://github.com/org/closed-hw');
      await write('draft-gh', 'draft: true\nproduct:\n  open_hardware: true\n  repo_url: https://github.com/org/draft-hw');

      const repos = await loadHardwareRepos(tmp);
      assert.deepEqual(Array.from(repos.entries()), [['open-gh', 'org/open-hw']]);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
