"use strict";

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  splitFrontMatter,
  splitValueAndComment,
  normalizeInlineList,
  normalizeYaml,
  normalizeToml,
} = require('../normalizeContent');

describe('normalizeContent transformations', () => {
  it('splits YAML and TOML front matter preserving line endings', () => {
    const y = splitFrontMatter('---\ntitle: "Hi"\n---\nBody\n');
    assert.equal(y.kind, 'yaml');
    assert.deepEqual(y.lines, ['title: "Hi"']);
    assert.equal(y.body, 'Body\n');

    const t = splitFrontMatter('+++\ntitle = "Hi"\n+++\nBody');
    assert.equal(t.kind, 'toml');
    assert.deepEqual(t.lines, ['title = "Hi"']);
  });

  it('splits inline YAML comments without truncating # inside quotes', () => {
    assert.deepEqual(splitValueAndComment(' "foo # bar" # trailing'), ['"foo # bar"', ' # trailing']);
    assert.deepEqual(splitValueAndComment(" 'a#b'"), ["'a#b'", '']);
  });

  it('normalizes inline person lists to contributor slugs', () => {
    const slugs = new Set(['jane-doe']);
    const titleToSlug = new Map([['jane doe', 'jane-doe']]);
    const [out, changed] = normalizeInlineList('["Jane Doe", "External Person"]', slugs, titleToSlug);
    assert.equal(changed, true);
    assert.equal(out, '["jane-doe", "External Person"]');
  });

  it('rewrites deprecated keys, prunes cascaded type, converts scalar author, and appends cascade', () => {
    const slugs = new Set(['jane-doe', 'john-smith']);
    const titleToSlug = new Map([['jane doe', 'jane-doe'], ['john smith', 'john-smith']]);
    const personKeys = new Set(['author', 'maintainer', 'maintainers']);
    const input = [
      'title: "Demo"',
      'type: "workshops"',
      'date-end: "2026-01-01"',
      'layout: "community_projects"',
      'author: "Jane Doe" # speaker',
      'production_credits:',
      '  - name: "John Smith"',
      '    role: "Host"',
      'contributors:',
      '  - name: "Jane Doe"',
      '    role: "Lead"',
    ];
    const [lines, changed] = normalizeYaml(input, slugs, titleToSlug, null, 'workshops', personKeys);
    assert.equal(changed, true);
    const joined = lines.join('\n');
    assert.ok(!joined.includes('type: "workshops"'));
    assert.ok(joined.includes('date_end: "2026-01-01"'));
    assert.ok(joined.includes('layout: "community-projects"'));
    assert.ok(joined.includes('author: # speaker\n  - "jane-doe"'));
    assert.ok(joined.includes('  - name: "john-smith"'));
    assert.ok(joined.includes('  - slug: "jane-doe"'));

    const [secLines, secChanged] = normalizeYaml(['title: "Workshops"'], slugs, titleToSlug, 'workshops', null, personKeys);
    assert.equal(secChanged, true);
    assert.deepEqual(secLines.slice(-2), ['cascade:', '  type: "workshops"']);
  });

  it('appends [cascade] to TOML section front matter when missing', () => {
    const [out, changed] = normalizeToml(['title = "Section"'], 'workshops');
    assert.equal(changed, true);
    assert.ok(out.includes('[cascade]'));
    assert.ok(out.includes('type = "workshops"'));
    const [, second] = normalizeToml(out, 'workshops');
    assert.equal(second, false);
  });
});
