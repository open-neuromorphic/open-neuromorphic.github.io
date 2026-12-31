"use strict";

const { describe, it } = require('node:test');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  parseIconSpec,
  auditIcons,
  auditLayouts,
  auditPartialContracts,
  auditDomBindings,
  auditAssets,
} = require('../lib/validators/assetsAndTemplates');
const {
  auditConfigAndDataLinks,
  auditStackLayersData,
  auditSupportersAndProjectsData,
} = require('../lib/validators/configAndData');
const { auditContentFiles } = require('../lib/validators/contentFrontmatter');
const { verifyBuild, parseTagAttrs, resolveInternalUrl } = require('../verifyBuild');

async function makeTempTree(files) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'onm-test-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, 'utf8');
  }
  return dir;
}

describe('assetsAndTemplates validators', () => {
  it('parses Font Awesome icon specs across styles and modifiers', () => {
    assert.deepEqual(parseIconSpec('fas fa-fw fa-brain'), { style: 'solid', name: 'brain' });
    assert.deepEqual(parseIconSpec('fab fa-github'), { style: 'brands', name: 'github' });
    assert.deepEqual(parseIconSpec('regular calendar-plus'), { style: 'regular', name: 'calendar-plus' });
  });

  it('catches layout invariant violations and partial contract mismatches', async () => {
    const dir = await makeTempTree({
      'layouts/_partials/good.html': '{{/* INPUT CONTRACT\ntitle (string) required\nopt (string) optional\n*/}}<p>{{ .title }}</p>',
      'layouts/_partials/bad.html': '{{ return 1 }}{{ return 2 }}{{ site.Data.foo }}{{ "x" | relLangURL }}',
      'layouts/home.html': '{{ partial "good.html" (dict "wrong" (lower (default "x" ""))) }}{{ partial "missing.html" . }}',
      'assets/js/demo.js': 'const a = document.getElementById("ok-id"); const t = document.querySelector(\'[data-target="ok-modal"]\'); const b = document.getElementById("ghost-id");',
      'layouts/page.html': '<div id="ok-id" data-target="ok-modal"></div>',
      'assets/css/bad.css': '@mixin foo { color: red; }',
    });
    try {
      const partials = path.join(dir, 'layouts', '_partials');
      const layoutFiles = [
        path.join(dir, 'layouts/_partials/good.html'),
        path.join(dir, 'layouts/_partials/bad.html'),
        path.join(dir, 'layouts/home.html'),
        path.join(dir, 'layouts/page.html'),
      ];
      const layoutErrs = await auditLayouts(dir, partials, layoutFiles);
      const msgs = layoutErrs.map(([, m]) => m).join('\n');
      assert.match(msgs, /missing INPUT CONTRACT/);
      assert.match(msgs, /2 return statements/);
      assert.match(msgs, /deprecated site\.Data/);
      assert.match(msgs, /relLangURL/);
      assert.match(msgs, /missing partial target/);

      const contractErrs = await auditPartialContracts(dir, partials, layoutFiles);
      const cMsgs = contractErrs.map(([, m]) => m).join('\n');
      assert.match(cMsgs, /undocumented key "wrong"/);
      assert.match(cMsgs, /missing required key "title"/);

      const domErrs = await auditDomBindings(dir, layoutFiles, path.join(dir, 'assets/js'));
      assert.equal(domErrs.length, 1);
      assert.match(domErrs[0][1], /#ghost-id/);

      const sharedCache = new Map();
      const assetErrs = await auditAssets(dir, path.join(dir, 'assets/js'), path.join(dir, 'assets/css'), sharedCache);
      assert.ok(assetErrs.some(([, m]) => /Sass-only syntax/.test(m)));
      assert.equal(sharedCache.size, 2);
      const cachedDomErrs = await auditDomBindings(dir, layoutFiles, path.join(dir, 'assets/js'), sharedCache);
      assert.equal(cachedDomErrs.length, 1);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('validates stack_layers registry, icons/paths, and event frontmatter', async () => {
    const mk = (id, step, icon, p) =>
      `[[layers]]\nid = "${id}"\nstep = "${step}"\ntitle = "L${step}"\nshort_label = "S${step}"\n`
      + `summary = "D"\nexamples = "E"\npath = "${p}"\ncta = "Go"\nicon = "${icon}"\ntone = "indigo"\n`;
    const dir = await makeTempTree({
      'data/schema.toml': '[enums]\nstack_layers = ["layer-01", "layer-02", "layer-03", "layer-04"]\n',
      'data/event-types.toml': '[[event_types]]\nid = "workshops"\nsection = "workshops"\nhas_leaf_events = true\n',
      'data/used_icons.yml': 'fontawesome_svgs:\n  - { style: solid, name: database }\n'
        + '  - { style: solid, name: brain }\n  - { style: solid, name: layer-group }\n'
        + '  - { style: solid, name: microchip }\n',
      'data/stack_layers.toml':
        mk('layer-01', '01', 'database', 'neuromorphic-computing/software/data-tools')
        + mk('layer-02', '02', 'brain', 'neuromorphic-computing/software/snn-frameworks')
        + mk('layer-03', '03', 'layer-group', 'neuromorphic-computing/software/compilers')
        + mk('layer-04', '04', 'microchip', 'neuromorphic-computing/hardware'),
      'content/workshops/_index.md': '---\ntitle: Workshops\ncascade:\n  type: workshops\n---\n',
      'content/workshops/ok/index.md': '---\ntitle: OK\ndate: 2025-01-01\nstack_layers: ["layer-01"]\n'
        + 'chapters:\n  - time: "01:30"\n    title: Intro\n---\n',
      'content/workshops/bad/index.md': '---\ntitle: Bad\ndate: 2025-01-01\nstack_layers: ["layer-99"]\n'
        + 'chapters:\n  - time: ""\n    title: ""\n---\n',
      'content/workshops/miss/index.md': '---\ntitle: Miss\ndate: 2025-01-01\n---\n',
    });
    try {
      assert.deepEqual(await auditStackLayersData(dir), []);
      assert.deepEqual((await auditIcons(dir, [])).errors, []);
      const validPaths = new Set([
        'workshops', 'neuromorphic-computing/software/data-tools',
        'neuromorphic-computing/software/snn-frameworks',
        'neuromorphic-computing/software/compilers', 'neuromorphic-computing/hardware',
      ]);
      assert.deepEqual(await auditConfigAndDataLinks(dir, validPaths), []);
      const res = await auditContentFiles({
        root: dir, contentDir: path.join(dir, 'content'),
        validSwCats: new Set(), softwareSlugs: new Set(), hardwareSlugs: new Set(),
        initiativeSlugs: new Set(), recordPersonRef: () => {},
      });
      const txt = res.taxonomyErrors.map(([f, m]) => `${f}: ${m}`).join('\n');
      assert.doesNotMatch(txt, /ok\/index/);
      assert.match(txt, /bad\/index.*invalid stack_layers entry "layer-99"/);
      assert.match(txt, /bad\/index.*chapters\[0\]\.time/);
      assert.match(txt, /bad\/index.*chapters\[0\]\.title/);
      assert.match(txt, /miss\/index.*requires non-empty stack_layers/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('validates community_projects.toml slugs, repo format, duplicates, and exclude', async () => {
    const dir = await makeTempTree({
      'data/community_projects.toml': [
        '[[projects]]',
        'name = "snnTorch"',
        'slug = "snntorch"',
        '[[projects]]',
        'name = "Duplicate"',
        'slug = "snntorch"',
        '[[projects]]',
        'name = "Unknown"',
        'slug = "missing-tool"',
        '[[projects]]',
        'name = "BadRepo"',
        'repo = "https://github.com/org/repo"',
        '[[projects]]',
        'name = "BrokenStub"',
        'description = "No slug or repo"',
        '[[projects]]',
        'name = "ValidCustom"',
        'repo = "open-neuromorphic/open-neuromorphic.github.io"',
        'docs_url = "https://open-neuromorphic.org/"',
        '[[projects]]',
        'name = "ExcludedStub"',
        'exclude = true',
      ].join('\n'),
    });
    try {
      const errs = await auditSupportersAndProjectsData(dir, new Set(['snntorch']), new Set());
      const msgs = errs.map(([, m]) => m).join('\n');
      assert.match(msgs, /duplicate project slug "snntorch"/);
      assert.match(msgs, /unknown software slug "missing-tool"/);
      assert.match(msgs, /invalid repo format/);
      assert.match(msgs, /BrokenStub.*requires at least one of slug or repo/);
      assert.doesNotMatch(msgs, /ValidCustom/);
      assert.doesNotMatch(msgs, /ExcludedStub/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('checks partial targets in assignments, with blocks and nested calls, but not in comments', async () => {
    const dir = await makeTempTree({
      'layouts/home.html': [
        '{{/* Usage: partial "commented.html" . */}}',
        '{{ $x := partial "assigned.html" . }}',
        '{{- $y := partialCached "cached.html" . -}}',
        '{{ with partial "with.html" . }}{{ . }}{{ end }}',
        '{{ range (partial "nested.html" .) }}{{ . }}{{ end }}',
        '{{ partial "direct.html" . }}',
      ].join('\n'),
    });
    try {
      const errs = await auditLayouts(dir, path.join(dir, 'layouts/_partials'), [path.join(dir, 'layouts/home.html')]);
      const missing = errs.map(([, m]) => m.match(/^missing partial target "(.+)"$/)).filter(Boolean).map((m) => m[1]);
      assert.deepEqual(missing.sort(), ['assigned.html', 'cached.html', 'direct.html', 'nested.html', 'with.html']);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

describe('verifyBuild artifact checks', () => {
  it('parses quoted and Hugo-minified unquoted HTML attributes', () => {
    const attrs = parseTagAttrs('<link rel=canonical href=https://open-neuromorphic.org/about/ data-x="a b" defer>');
    assert.equal(attrs.rel, 'canonical');
    assert.equal(attrs.href, 'https://open-neuromorphic.org/about/');
    assert.equal(attrs['data-x'], 'a b');
    assert.equal(attrs.defer, '');
  });

  it('resolves internal URLs against basePath and ignores external hosts', () => {
    assert.equal(resolveInternalUrl('https://example.com/a', '/', 'https://open-neuromorphic.org', '/'), null);
    assert.deepEqual(
      resolveInternalUrl('/repo/about/#team', '/', 'https://owner.github.io', '/repo/'),
      { path: '/about/', fragment: 'team' }
    );
    assert.deepEqual(
      resolveInternalUrl('/repo', '/about/', 'https://owner.github.io', '/repo/'),
      { path: '/', fragment: '' }
    );
    assert.deepEqual(
      resolveInternalUrl('/repo/', '/about/', 'https://owner.github.io', '/repo/'),
      { path: '/', fragment: '' }
    );
    assert.equal(
      resolveInternalUrl('https://owner.github.io/other-repo/', '/', 'https://owner.github.io', '/repo/'),
      null
    );
  });

  it('passes a valid minified build and catches broken links, JSON-LD, sprites, and template leaks', async () => {
    const validCss = '.lb-open{}.contrib-filter-btn{}.is-dropdown-open{}.cookie-box-hide{}.is-active{}.contribution-bubble{}.event-type-tag-link{}';
    const validIndex = '<!doctype html><html><head><title>Home</title><meta name=description content="Desc">'
      + '<link rel=canonical href=https://open-neuromorphic.org/><link rel=stylesheet href=/css/style.min.css>'
      + '<script type=application/ld+json>{"@context":"https://schema.org","@type":"Organization","name":"ONM"}</script>'
      + '</head><body><svg><symbol id=icon-solid-brain></symbol></svg><svg><use href=#icon-solid-brain></use></svg>'
      + '<div data-search-client=/_search/client.js></div><a href=/about/#team>About</a>'
      + '<math><annotation encoding="application/x-tex">\\frac{{a}}{{b}}</annotation></math>'
      + '<script src=/js/script.js></script></body></html>';
    const validAbout = '<!doctype html><html><head><title>About</title><meta name=description content="About">'
      + '<link rel=canonical href=https://open-neuromorphic.org/about/></head><body><h2 id=team>Team</h2></body></html>';
    const valid404 = '<!doctype html><html><head><title>404</title><meta name=description content="Not found"></head><body>404</body></html>';
    const aliasHtml = '<!doctype html><html><head><meta http-equiv=refresh content="0; url=https://open-neuromorphic.org/about/"></head></html>';

    const dir = await makeTempTree({
      'public/index.html': validIndex,
      'public/about/index.html': validAbout,
      'public/404.html': valid404,
      'public/old-about/index.html': aliasHtml,
      'public/googleecfb1c28dfd3363b.html': 'google-site-verification: googleecfb1c28dfd3363b.html',
      'public/css/style.min.css': validCss,
      'public/js/script.js': 'console.log(1);',
      'public/_search/client.js': 'export function createSearch(){}',
      'public/sitemap.xml': '<urlset><url><loc>https://open-neuromorphic.org/</loc></url></urlset>',
      'public/video-sitemap.xml': '<urlset></urlset>',
      'public/index.xml': '<rss><channel><item><title>Post</title></item></channel></rss>',
      'public/graph.json': JSON.stringify({ schema_version: 1, organizations: [1], contributors: [1], software: [1], hardware: [1], events: [1] }),
      'public/llms.txt': '# Open Neuromorphic\n- https://open-neuromorphic.org/graph.json\n',
      'public/github-profile.json': JSON.stringify({
        schema_version: 1,
        metrics: { software_count: 1, hardware_count: 1, collaborators_count: 1, organizations_count: 1, contributors_count: 1 },
        collaboration_network: { count: 1, collaborators: [{ name: 'Demo', kind: 'project', url: 'https://open-neuromorphic.org/' }] },
        research_shorts: [],
        recent_articles: [],
        mission_board: { featured_issues: [] },
      }),
    });

    try {
      const okRes = await verifyBuild({ root: dir, publicDir: 'public', strictFragments: true });
      assert.equal(okRes.ok, true, JSON.stringify(okRes.errors));
      assert.equal(okRes.counts.alias_pages, 1);

      await fs.writeFile(
        path.join(dir, 'public/about/index.html'),
        '<!doctype html><html><head><title>About</title><meta name=description content="About">'
        + '<link rel=canonical href=https://open-neuromorphic.org/about/>'
        + '<script type=application/ld+json>{bad json</script></head>'
        + '<body><a href=/missing-page/>Broken</a><svg><use href=#icon-solid-missing></use></svg>ZgotmplZ</body></html>',
        'utf8'
      );
      const badRes = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.equal(badRes.ok, false);
      const rules = new Set(badRes.errors.map((e) => e.rule));
      assert.ok(rules.has('invalid-jsonld'));
      assert.ok(rules.has('broken-link'));
      assert.ok(rules.has('missing-svg-symbol'));
      assert.ok(rules.has('template-leak'));
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('rejects taxonomy outputs and links when disableKinds disables them', async () => {
    const validCss =
      '.lb-open{}.contrib-filter-btn{}.is-dropdown-open{}'
      + '.cookie-box-hide{}.is-active{}.contribution-bubble{}.event-type-tag-link{}';
    const html = (title, canonical) =>
      `<!doctype html><html><head><title>${title}</title><meta name=description content="Desc">`
      + `<link rel=canonical href=${canonical}></head><body>OK</body></html>`;
    const dir = await makeTempTree({
      'config/_default/hugo.toml':
        'baseURL = "https://open-neuromorphic.org/"\ndisableKinds = ["taxonomy", "term"]\n',
      'data/homepage.toml': '[[journey_ribbons]]\ncta_link = "/tags/onr/"\n',
      'public/index.html': html('Home', 'https://open-neuromorphic.org/'),
      'public/404.html': html('404', 'https://open-neuromorphic.org/404.html'),
      'public/tags/index.html': html('Tags', 'https://open-neuromorphic.org/tags/'),
      'public/css/style.min.css': validCss,
      'public/_search/client.js': 'export function createSearch(){}',
      'public/sitemap.xml': '<urlset><url><loc>https://open-neuromorphic.org/</loc></url></urlset>',
      'public/video-sitemap.xml': '<urlset></urlset>',
      'public/index.xml': '<rss><channel><item><title>Post</title></item></channel></rss>',
      'public/graph.json': JSON.stringify({
        schema_version: 1, organizations: [1], contributors: [1],
        software: [1], hardware: [1], events: [1],
      }),
      'public/llms.txt': '# Open Neuromorphic\n- https://open-neuromorphic.org/graph.json\n',
      'public/github-profile.json': JSON.stringify({
        schema_version: 1,
        metrics: { software_count: 1, hardware_count: 1, collaborators_count: 1, organizations_count: 1, contributors_count: 1 },
        collaboration_network: { count: 1, collaborators: [{ name: 'Demo', kind: 'project', url: 'https://open-neuromorphic.org/' }] },
        research_shorts: [],
        recent_articles: [],
        mission_board: { featured_issues: [] },
      }),
    });
    try {
      const badRes = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.equal(badRes.ok, false);
      assert.ok(badRes.errors.some(
        (e) => e.rule === 'unexpected-taxonomy-output' && e.file === 'tags/index.html'
      ));

      await fs.rm(path.join(dir, 'public/tags'), { recursive: true, force: true });
      const okRes = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.equal(okRes.ok, true, JSON.stringify(okRes.errors));

      await fs.writeFile(
        path.join(dir, 'public/graph.json'),
        JSON.stringify({ schema_version: 1, organizations: [{ id: 'o1' }], contributors: [{ id: 'p1', org_id: 'missing-org' }], software: [{ id: 's1' }], hardware: [{ id: 'h1' }], events: [{ id: 'e1' }] }),
        'utf8'
      );
      const kgBad = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.ok(kgBad.errors.some((e) => e.rule === 'dangling-graph-ref'));

      await fs.writeFile(
        path.join(dir, 'public/index.html'),
        '<!doctype html><html><head><title>Home</title><meta name=description content="Desc">'
        + '<link rel=canonical href=https://open-neuromorphic.org/>'
        + '<meta property=og:image content=https://open-neuromorphic.org/images/missing-og.jpg>'
        + '<script type=application/ld+json>{"@context":"https://schema.org","@type":"Person",'
        + '"@id":"https://open-neuromorphic.org/contributors/ghost/#person"}</script>'
        + '</head><body>OK</body></html>',
        'utf8'
      );
      const seoBad = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.ok(seoBad.errors.some((e) => e.rule === 'broken-og-image'));

      await fs.writeFile(
        path.join(dir, 'public/github-profile.json'),
        JSON.stringify({ schema_version: 99, metrics: {}, research_shorts: [], recent_articles: [], mission_board: { featured_issues: [] } }),
        'utf8'
      );
      const gpBad = await verifyBuild({ root: dir, publicDir: 'public' });
      assert.ok(gpBad.errors.some((e) => e.rule === 'invalid-github-profile'));
      assert.ok(seoBad.errors.some((e) => e.rule === 'dangling-jsonld-id'));

      const broken = await auditConfigAndDataLinks(dir, new Set(['']));
      assert.ok(broken.some(
        ([src, link]) => src === 'data/homepage.toml' && link === '/tags/onr/'
      ));
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

describe('validateContent person references', () => {
  it('reports slug-shaped references without a profile and accepts external full names and drafts', async () => {
    const dir = await makeTempTree({
      'content/contributors/jane-doe/index.md': '---\ntitle: "Jane Doe"\n---\n',
      'content/blog/new-post/index.md': '---\ntitle: "New Post"\ndraft: true\nauthor:\n  - "contributor-slug"\n---\n',
      'data/governance.toml':
        '[[voting_members]]\nslug = "jane-doe"\n\n[[voting_members]]\nslug = "jane-deo"\n\n[[voting_members]]\nname = "Anne-Marie External"\n',
    });
    try {
      const run = spawnSync(
        process.execPath,
        [path.join(__dirname, '..', 'validateContent.js'), '--strict', '--json'],
        { cwd: dir, encoding: 'utf8' }
      );
      const report = JSON.parse(run.stdout);
      assert.equal(run.status, 1);
      assert.equal(report.counts.unknown_people, 2);
      assert.deepEqual(
        (report.errors.unknown_slugs || []).map(([src, , ref]) => [src, ref]),
        [['data/governance.toml', 'jane-deo']]
      );
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
