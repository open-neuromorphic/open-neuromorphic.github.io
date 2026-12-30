#!/usr/bin/env node
"use strict";

const fs = require('fs/promises');
const path = require('path');

let toml = null;
try { toml = require('@iarna/toml'); } catch {}

const GOOGLE_VERIFY_RE = /^google[0-9a-f]+\.html$/i;
const ENTITY_ID_RE = /(?:(?<!\/neuromorphic-computing)\/organizations\/#[a-z0-9-]+|#(person|software|hardware|initiative|blogposting|scholarlyarticle|event|video|article|organization))$/i;
const CRITICAL_CSS_CLASSES = [
  'lb-open',
  'contrib-filter-btn',
  'is-dropdown-open',
  'cookie-box-hide',
  'is-active',
  'event-type-tag-link',
];

async function pathExists(filePath) {
  try { await fs.stat(filePath); return true; } catch { return false; }
}

function toPosixRel(root, targetPath) {
  return path.relative(root, targetPath).split(path.sep).join('/');
}

function parseArgs(argv) {
  let dir = 'public';
  let baseUrl = process.env.BASE_URL || '';
  let json = false;
  let strictFragments = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--strict-fragments') strictFragments = true;
    else if (a === '--dir' && argv[i + 1]) dir = argv[++i];
    else if (a.startsWith('--dir=')) dir = a.slice('--dir='.length);
    else if (a === '--base-url' && argv[i + 1]) baseUrl = argv[++i];
    else if (a.startsWith('--base-url=')) baseUrl = a.slice('--base-url='.length);
  }
  return { dir, baseUrl, json, strictFragments };
}

function parseTagAttrs(tagStr) {
  const attrs = {};
  const body = tagStr.replace(/^<[a-zA-Z0-9:-]+/, '').replace(/\/?>$/, '');
  const re = /([a-zA-Z0-9_:@-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const k = m[1].toLowerCase();
    const v = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : ''));
    attrs[k] = v;
  }
  return attrs;
}

function htmlRouteFromRel(relPosix) {
  if (relPosix === 'index.html') return '/';
  if (relPosix.endsWith('/index.html')) return `/${relPosix.slice(0, -'index.html'.length)}`;
  return `/${relPosix}`;
}

function stripNonProseBlocks(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '')
    .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, '');
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function compileRedirectMatchers(rules) {
  const matchers = [];
  for (const r of rules) {
    if (!r || !r.path || !r.target) continue;
    const pat = String(r.path);
    const esc = (s) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = !pat.includes('*') && pat.length > 1 && pat.endsWith('/')
      ? new RegExp(`^${esc(pat.slice(0, -1))}/?$`)
      : new RegExp(`^${pat.split('*').map(esc).join('(.*)')}$`);
    matchers.push({ regex, path: pat, target: String(r.target) });
  }
  return matchers;
}

function resolveInternalUrl(rawUrl, pageRoute, baseOrigin, basePath) {
  const decoded = decodeHtmlEntities(String(rawUrl || '').trim());
  if (!decoded || decoded === '#') return null;
  if (/^(?:mailto:|tel:|data:|javascript:|\/\/)/i.test(decoded)) return null;
  let rel = decoded;
  const trimmedBase = basePath && basePath !== '/' ? basePath.replace(/\/+$/, '') : '';
  if (/^https?:\/\//i.test(decoded)) {
    try {
      const u = new URL(decoded);
      if (!baseOrigin || u.origin.toLowerCase() !== baseOrigin.toLowerCase()) return null;
      if (trimmedBase && u.pathname !== trimmedBase && !u.pathname.startsWith(basePath)) return null;
      rel = `${u.pathname}${u.search}${u.hash}`;
    } catch {
      return { malformed: decoded };
    }
  }
  const hashIdx = rel.indexOf('#');
  const fragment = hashIdx >= 0 ? rel.slice(hashIdx + 1) : '';
  const withoutHash = hashIdx >= 0 ? rel.slice(0, hashIdx) : rel;
  const queryIdx = withoutHash.indexOf('?');
  let pathPart = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;

  if (!pathPart) return { path: pageRoute, fragment };
  if (!pathPart.startsWith('/')) {
    const baseDir = pageRoute.endsWith('/') ? pageRoute : path.posix.dirname(pageRoute);
    pathPart = path.posix.resolve(baseDir, pathPart);
  }
  if (trimmedBase) {
    if (pathPart === trimmedBase) {
      pathPart = '/';
    } else if (pathPart.startsWith(basePath)) {
      pathPart = `/${pathPart.slice(basePath.length)}`.replace(/^\/+/, '/');
    }
  }
  try { pathPart = decodeURIComponent(pathPart); } catch {}
  return { path: pathPart, fragment };
}

function lookupRoute(targetPath, routeSet, redirectMatchers) {
  if (routeSet.has(targetPath)) return targetPath;
  const withSlash = targetPath.endsWith('/') ? targetPath : `${targetPath}/`;
  if (routeSet.has(withSlash)) return withSlash;
  const withoutSlash = targetPath.length > 1 && targetPath.endsWith('/') ? targetPath.slice(0, -1) : targetPath;
  if (routeSet.has(withoutSlash)) return withoutSlash;
  for (const m of redirectMatchers) {
    if (m.regex.test(targetPath) || m.regex.test(withSlash)) return '__redirect__';
  }
  return null;
}

async function loadSiteConfig(root, baseUrlOverride = '', pubRoot = '') {
  let baseUrlStr = String(baseUrlOverride || '').trim();
  if (!baseUrlStr && pubRoot) {
    const builtGraph = path.join(pubRoot, 'graph.json');
    if (await pathExists(builtGraph)) {
      try {
        const g = JSON.parse(await fs.readFile(builtGraph, 'utf8'));
        if (g && g.site && typeof g.site.url === 'string' && g.site.url.trim()) {
          baseUrlStr = g.site.url.trim();
        }
      } catch {}
    }
  }
  const hugoToml = path.join(root, 'config', '_default', 'hugo.toml');
  let disableKinds = [];
  let taxonomyPlurals = ['tags', 'categories'];
  if (await pathExists(hugoToml)) {
    const raw = await fs.readFile(hugoToml, 'utf8');
    if (toml) {
      try {
        const parsed = toml.parse(raw);
        if (!baseUrlStr) baseUrlStr = String(parsed.baseURL || '');
        if (Array.isArray(parsed.disableKinds)) {
          disableKinds = parsed.disableKinds.map((k) => String(k).toLowerCase());
        }
        const taxCfg = parsed.taxonomies || parsed.Taxonomies;
        if (taxCfg && typeof taxCfg === 'object') {
          const plurals = Object.values(taxCfg)
            .map((v) => String(v || '').trim().toLowerCase())
            .filter(Boolean);
          if (plurals.length > 0) {
            taxonomyPlurals = Array.from(new Set([...taxonomyPlurals, ...plurals]));
          }
        }
      } catch {}
    } else {
      const m = !baseUrlStr && raw.match(/^\s*baseURL\s*=\s*["']([^"']+)["']/m);
      if (m) baseUrlStr = m[1];
      const dk = raw.match(/^\s*disableKinds\s*=\s*\[([^\]]*)\]/m);
      if (dk) {
        disableKinds = Array.from(
          dk[1].matchAll(/["']([^"']+)["']/g),
          (x) => x[1].toLowerCase()
        );
      }
    }
  }
  let baseOrigin = 'https://open-neuromorphic.org';
  let basePath = '/';
  if (baseUrlStr) {
    try {
      const u = new URL(baseUrlStr);
      baseOrigin = u.origin;
      basePath = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
    } catch {}
  }
  let redirects = [];
  const redirPath = path.join(root, 'data', 'redirects.toml');
  if (toml && (await pathExists(redirPath))) {
    try {
      const parsed = toml.parse(await fs.readFile(redirPath, 'utf8'));
      if (Array.isArray(parsed.redirects)) redirects = parsed.redirects;
    } catch {}
  }
  return { baseOrigin, basePath, redirects, disableKinds, taxonomyPlurals };
}

async function verifyBuild({ root = process.cwd(), publicDir = 'public', baseUrl = '', strictFragments = false } = {}) {
  const pubRoot = path.isAbsolute(publicDir) ? publicDir : path.join(root, publicDir);
  const errors = [];
  const warnings = [];
  const addErr = (file, rule, message) => errors.push({ file, rule, message });
  const addWarn = (file, rule, message) => warnings.push({ file, rule, message });

  if (!(await pathExists(pubRoot))) {
    addErr(publicDir, 'missing-public', `Build output directory not found: ${pubRoot}`);
    return { ok: false, counts: { html_pages: 0, alias_pages: 0, search_files: 0, errors: errors.length, warnings: 0 }, errors, warnings };
  }

  const { baseOrigin, basePath, redirects, disableKinds, taxonomyPlurals } =
    await loadSiteConfig(root, baseUrl, pubRoot);
  const redirectMatchers = compileRedirectMatchers(redirects);
  const disabledKinds = new Set(disableKinds);
  const taxonomiesDisabled = disabledKinds.has('taxonomy') && disabledKinds.has('term');
  const disabledTaxonomyDirs = new Set(taxonomyPlurals);

  const allFiles = [];
  const walkAll = async (dir) => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walkAll(full);
      else allFiles.push(full);
    }
  };
  await walkAll(pubRoot);

  const routeSet = new Set(['/']);
  const htmlFiles = [];
  const cssFiles = [];
  let searchFiles = 0;
  let searchBytes = 0;

  for (const full of allFiles) {
    const rel = toPosixRel(pubRoot, full);
    if (
      taxonomiesDisabled &&
      rel.includes('/') &&
      disabledTaxonomyDirs.has(rel.split('/')[0].toLowerCase())
    ) {
      addErr(
        rel,
        'unexpected-taxonomy-output',
        'Taxonomy/term output published while disableKinds disables taxonomy and term'
      );
    }
    routeSet.add(`/${rel}`);
    if (rel === 'index.html') routeSet.add('/');
    else if (rel.endsWith('/index.html')) routeSet.add(`/${rel.slice(0, -'index.html'.length)}`);
    if (rel.endsWith('.html')) htmlFiles.push({ full, rel });
    if (rel.startsWith('css/') && rel.endsWith('.css')) cssFiles.push({ full, rel });
    if (rel.startsWith('_search/')) {
      searchFiles += 1;
      searchBytes += (await fs.stat(full)).size;
    }
  }
  htmlFiles.sort((a, b) => a.rel.localeCompare(b.rel));

  for (const reqFile of ['index.html', '404.html', 'sitemap.xml', 'video-sitemap.xml', 'index.xml', 'graph.json', 'llms.txt', 'github-profile.json']) {
    if (!(await pathExists(path.join(pubRoot, reqFile)))) {
      addErr(reqFile, 'missing-artifact', `Required build artifact ${reqFile} is missing`);
    }
  }

  if (searchFiles === 0 || searchBytes === 0) {
    addErr('_search/', 'missing-search-index', 'Native Hugo SearchClient index directory _search/ is missing or empty');
  }

  const styleCss = cssFiles.find((f) => /^css\/style[^/]*\.css$/.test(f.rel));
  if (!styleCss) {
    addErr('css/', 'missing-stylesheet', 'Compiled main stylesheet css/style*.css not found');
  } else {
    const cssText = await fs.readFile(styleCss.full, 'utf8');
    for (const cls of CRITICAL_CSS_CLASSES) {
      if (!new RegExp(`\\.${cls}(?![a-zA-Z0-9_-])`).test(cssText)) {
        addErr(styleCss.rel, 'missing-css-class', `Critical CSS class .${cls} was tree-shaken or missing`);
      }
    }
  }

  const checkXml = async (rel, rootTag, itemTag) => {
    const p = path.join(pubRoot, rel);
    if (!(await pathExists(p))) return;
    const raw = await fs.readFile(p, 'utf8');
    if (!raw.includes(`<${rootTag}`)) addErr(rel, 'invalid-xml', `Missing <${rootTag}> root element`);
    if (itemTag && !raw.includes(`<${itemTag}`)) addErr(rel, 'empty-xml', `No <${itemTag}> entries found`);
  };
  await checkXml('sitemap.xml', 'urlset', 'loc');
  await checkXml('video-sitemap.xml', 'urlset', null);
  await checkXml('index.xml', 'rss', 'item');

  const kgIds = new Set();
  const graphPath = path.join(pubRoot, 'graph.json');
  if (await pathExists(graphPath)) {
    try {
      const g = JSON.parse(await fs.readFile(graphPath, 'utf8'));
      if (g.schema_version !== 1) addErr('graph.json', 'invalid-graph', `Unexpected schema_version: ${g.schema_version}`);
      for (const k of ['organizations', 'contributors', 'software', 'hardware', 'events']) {
        if (!Array.isArray(g[k]) || g[k].length === 0) {
          addErr('graph.json', 'empty-graph-section', `graph.json.${k} is missing or empty`);
        }
      }
      if (g.site && g.site.id) kgIds.add(g.site.id);
      const kgSecs = ['organizations', 'contributors', 'software', 'hardware', 'events', 'initiatives', 'blog', 'research_papers', 'community_resources', 'volunteer_opportunities'];
      for (const sec of kgSecs) {
        for (const it of Array.isArray(g[sec]) ? g[sec] : []) { if (it && typeof it === 'object' && it.id) kgIds.add(it.id); }
      }
      const refKeys = ['author_ids', 'speaker_ids', 'host_ids', 'maintainer_ids', 'software_ids', 'hardware_ids', 'initiative_ids', 'contributor_ids', 'authored_item_ids', 'hosted_event_ids', 'active_initiative_ids', 'past_initiative_ids', 'maintained_software_ids', 'footprint_software_ids', 'footprint_hardware_ids'];
      for (const sec of kgSecs) {
        for (const it of Array.isArray(g[sec]) ? g[sec] : []) {
          if (!it || typeof it !== 'object') continue;
          if (it.org_id && !kgIds.has(it.org_id)) addErr('graph.json', 'dangling-graph-ref', `${sec} (${it.slug || it.id}) unknown org_id ${it.org_id}`);
          for (const rk of refKeys) {
            for (const tid of Array.isArray(it[rk]) ? it[rk] : []) { if (tid && !kgIds.has(tid)) addErr('graph.json', 'dangling-graph-ref', `${sec} (${it.slug || it.id}) ${rk} unknown id ${tid}`); }
          }
        }
      }
    } catch (e) {
      addErr('graph.json', 'invalid-json', `Failed to parse graph.json: ${e.message}`);
    }
  }

  const llmsPath = path.join(pubRoot, 'llms.txt');
  if (await pathExists(llmsPath)) {
    const llms = await fs.readFile(llmsPath, 'utf8');
    if (!llms.trimStart().startsWith('# ')) addErr('llms.txt', 'invalid-llms-txt', 'llms.txt must start with an H1 heading');
    if (!llms.includes('graph.json')) addErr('llms.txt', 'missing-graph-link', 'llms.txt does not link to graph.json');
    if (/searchindex\.json/i.test(llms)) addErr('llms.txt', 'stale-search-ref', 'llms.txt references removed searchindex.json');
  }

  const ghProfilePath = path.join(pubRoot, 'github-profile.json');
  if (await pathExists(ghProfilePath)) {
    try {
      const gp = JSON.parse(await fs.readFile(ghProfilePath, 'utf8'));
      if (gp.schema_version !== 1) {
        addErr('github-profile.json', 'invalid-github-profile', `Unexpected schema_version: ${gp.schema_version}`);
      }
      if (!gp.metrics || typeof gp.metrics !== 'object') {
        addErr('github-profile.json', 'invalid-github-profile', 'Missing metrics object');
      } else {
        for (const k of ['software_count', 'hardware_count', 'collaborators_count', 'organizations_count', 'contributors_count']) {
          if (typeof gp.metrics[k] !== 'number' || gp.metrics[k] <= 0) {
            addErr('github-profile.json', 'invalid-github-profile', `metrics.${k} must be a positive number`);
          }
        }
      }
      if (!gp.collaboration_network || !Array.isArray(gp.collaboration_network.collaborators) || gp.collaboration_network.collaborators.length === 0) {
        addErr('github-profile.json', 'invalid-github-profile', 'collaboration_network.collaborators must be a non-empty array');
      }
      if (!Array.isArray(gp.research_shorts)) {
        addErr('github-profile.json', 'invalid-github-profile', 'research_shorts must be an array');
      }
      if (!Array.isArray(gp.recent_articles)) {
        addErr('github-profile.json', 'invalid-github-profile', 'recent_articles must be an array');
      }
      if (!gp.mission_board || !Array.isArray(gp.mission_board.featured_issues)) {
        addErr('github-profile.json', 'invalid-github-profile', 'mission_board.featured_issues must be an array');
      }
    } catch (e) {
      addErr('github-profile.json', 'invalid-json', `Failed to parse github-profile.json: ${e.message}`);
    }
  }

  for (const r of redirects) {
    if (!r || !r.target) continue;
    const baseTarget = String(r.target).replace(/:splat.*$/, '');
    if (baseTarget.startsWith('/') && !lookupRoute(baseTarget, routeSet, [])) {
      addErr('data/redirects.toml', 'broken-redirect-target', `Redirect target ${JSON.stringify(r.target)} not found in build output`);
    }
  }

  const pageRecords = [];
  const idsByRoute = new Map();
  let aliasCount = 0;

  for (const { full, rel } of htmlFiles) {
    if (GOOGLE_VERIFY_RE.test(rel)) continue;
    const html = await fs.readFile(full, 'utf8');
    const route = htmlRouteFromRel(rel);
    const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
    let refreshTarget = null;
    for (const tag of metaTags) {
      const attrs = parseTagAttrs(tag);
      if ((attrs['http-equiv'] || '').toLowerCase() === 'refresh') {
        const mUrl = (attrs.content || '').match(/url\s*=\s*(.+)$/i);
        refreshTarget = mUrl ? mUrl[1].trim() : '';
        break;
      }
    }
    if (refreshTarget !== null) {
      aliasCount += 1;
      const resolved = resolveInternalUrl(refreshTarget, route, baseOrigin, basePath);
      if (resolved && !resolved.malformed && !lookupRoute(resolved.path, routeSet, redirectMatchers)) {
        addErr(rel, 'broken-alias', `Alias redirect target ${JSON.stringify(refreshTarget)} does not exist`);
      }
      continue;
    }

    const ids = new Set();
    const idTagRe = /<[a-zA-Z0-9:-]+\b[^>]*\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;
    let idm;
    while ((idm = idTagRe.exec(html)) !== null) {
      const val = idm[1] ?? idm[2] ?? idm[3] ?? '';
      if (val) ids.add(val);
    }
    idsByRoute.set(route, ids);
    pageRecords.push({ rel, route, html });
  }

  const canonicalOwners = new Map();

  for (const { rel, route, html } of pageRecords) {
    const is404 = rel === '404.html';
    const noCodeHtml = html.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '').replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '');
    if (/ZgotmplZ|%![svdf]\(/.test(noCodeHtml)) {
      addErr(rel, 'template-leak', 'Detected Go template escape/format leak (ZgotmplZ or %!...) in HTML');
    }
    if (/\{\{|\}\}/.test(stripNonProseBlocks(html))) {
      addErr(rel, 'template-leak', 'Detected unrendered {{ or }} delimiter in HTML');
    }

    const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    if (!titleMatch || !titleMatch[1].trim()) {
      addErr(rel, 'missing-title', 'Missing or empty <title> element');
    }

    const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
    let hasDesc = false;
    let isNoindex = false;
    for (const tag of metaTags) {
      const a = parseTagAttrs(tag);
      const name = (a.name || '').toLowerCase();
      const prop = (a.property || '').toLowerCase();
      const content = (a.content || '').trim();
      if (name === 'description' && content) hasDesc = true;
      if (name === 'robots' && /\bnoindex\b/i.test(content)) isNoindex = true;
      if (!is404 && (prop === 'og:image' || name === 'twitter:image') && content) {
        const res = resolveInternalUrl(content, route, baseOrigin, basePath);
        if (res && res.malformed) addErr(rel, 'malformed-url', `Malformed ${prop || name} URL ${JSON.stringify(content)}`);
        else if (res && !lookupRoute(res.path, routeSet, redirectMatchers)) {
          addErr(rel, 'broken-og-image', `Missing ${prop || name} asset ${JSON.stringify(content)}`);
        }
      }
    }
    if (!hasDesc) addErr(rel, 'missing-description', 'Missing or empty <meta name="description">');

    const linkTags = html.match(/<link\b[^>]*>/gi) || [];
    let canonicalHref = '';
    for (const tag of linkTags) {
      const attrs = parseTagAttrs(tag);
      const relAttr = (attrs.rel || '').toLowerCase().split(/\s+/);
      if (relAttr.includes('canonical') && attrs.href) canonicalHref = attrs.href.trim();
      if (relAttr.includes('stylesheet') && attrs.href) {
        const res = resolveInternalUrl(attrs.href, route, baseOrigin, basePath);
        if (res && res.malformed) addErr(rel, 'malformed-url', `Malformed stylesheet href ${JSON.stringify(attrs.href)}`);
        else if (res && !lookupRoute(res.path, routeSet, redirectMatchers)) {
          addErr(rel, 'broken-asset', `Missing stylesheet asset ${JSON.stringify(attrs.href)}`);
        }
      }
    }
    if (!is404) {
      if (!canonicalHref) {
        addErr(rel, 'missing-canonical', 'Missing <link rel="canonical">');
      } else if (canonicalOwners.has(canonicalHref)) {
        addErr(rel, 'duplicate-canonical', `Duplicate canonical ${canonicalHref} (also on ${canonicalOwners.get(canonicalHref)})`);
      } else {
        canonicalOwners.set(canonicalHref, rel);
      }
    }

    const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let sm;
    while ((sm = scriptRe.exec(html)) !== null) {
      const attrs = parseTagAttrs(`<script ${sm[1]}>`);
      if ((attrs.type || '').toLowerCase() === 'application/ld+json') {
        try {
          const parsed = JSON.parse(sm[2].trim());
          if (parsed['@context'] !== 'https://schema.org') {
            addErr(rel, 'invalid-jsonld', `JSON-LD @context expected https://schema.org, got ${JSON.stringify(parsed['@context'])}`);
          }
          const hasGraph = Array.isArray(parsed['@graph']) && parsed['@graph'].length > 0;
          if (!parsed['@type'] && !hasGraph) {
            addErr(rel, 'invalid-jsonld', 'JSON-LD payload missing @type and @graph');
          }
          if (!isNoindex && kgIds.size > 0) {
            const checkIds = (node) => {
              if (Array.isArray(node)) { node.forEach(checkIds); return; }
              if (!node || typeof node !== 'object') return;
              const nid = typeof node['@id'] === 'string' ? node['@id'] : '';
              if (nid && ENTITY_ID_RE.test(nid) && !kgIds.has(nid)) {
                addErr(rel, 'dangling-jsonld-id', `JSON-LD @id ${nid} not found in graph.json`);
              }
              for (const v of Object.values(node)) checkIds(v);
            };
            checkIds(parsed);
          }
        } catch (e) {
          addErr(rel, 'invalid-jsonld', `Invalid JSON-LD script block: ${e.message}`);
        }
      }
      if (attrs.src) {
        const res = resolveInternalUrl(attrs.src, route, baseOrigin, basePath);
        if (res && res.path === '/livereload.js') {
          addErr(rel, 'livereload-contamination', 'Found /livereload.js (stop any running hugo server and rebuild with rm -rf public && HUGO_ENVIRONMENT=production hugo ...)');
        } else if (res && res.malformed) addErr(rel, 'malformed-url', `Malformed script src ${JSON.stringify(attrs.src)}`);
        else if (res && !lookupRoute(res.path, routeSet, redirectMatchers)) {
          addErr(rel, 'broken-asset', `Missing script asset ${JSON.stringify(attrs.src)}`);
        }
      }
    }

    const symbolIds = new Set();
    for (const tag of html.match(/<symbol\b[^>]*>/gi) || []) {
      const attrs = parseTagAttrs(tag);
      if (attrs.id) symbolIds.add(attrs.id);
    }
    for (const tag of html.match(/<use\b[^>]*>/gi) || []) {
      const attrs = parseTagAttrs(tag);
      const href = attrs.href || attrs['xlink:href'] || '';
      if (href.startsWith('#icon-') && !symbolIds.has(href.slice(1))) {
        addErr(rel, 'missing-svg-symbol', `SVG <use href="${href}"> not defined in inline sprite`);
      }
    }

    const scClientMatch = html.match(/data-search-client\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
    if (scClientMatch) {
      const scUrl = scClientMatch[1] ?? scClientMatch[2] ?? scClientMatch[3] ?? '';
      const res = resolveInternalUrl(scUrl, route, baseOrigin, basePath);
      if (res && !lookupRoute(res.path, routeSet, redirectMatchers)) {
        addErr(rel, 'broken-asset', `Missing SearchClient bundle ${JSON.stringify(scUrl)}`);
      }
    }

    for (const tag of html.match(/<(?:img|source)\b[^>]*>/gi) || []) {
      const attrs = parseTagAttrs(tag);
      const urls = [];
      if (attrs.src) urls.push(attrs.src);
      if (attrs.srcset) {
        for (const cand of attrs.srcset.split(',')) {
          const u = cand.trim().split(/\s+/)[0];
          if (u) urls.push(u);
        }
      }
      for (const rawUrl of urls) {
        const res = resolveInternalUrl(rawUrl, route, baseOrigin, basePath);
        if (res && res.malformed) addErr(rel, 'malformed-url', `Malformed media URL ${JSON.stringify(rawUrl)}`);
        else if (res && !lookupRoute(res.path, routeSet, redirectMatchers)) {
          addErr(rel, 'broken-asset', `Missing media asset ${JSON.stringify(rawUrl)}`);
        }
      }
    }

    for (const tag of html.match(/<a\b[^>]*>/gi) || []) {
      const attrs = parseTagAttrs(tag);
      if (!attrs.href) continue;
      const res = resolveInternalUrl(attrs.href, route, baseOrigin, basePath);
      if (!res) continue;
      if (res.malformed) {
        addErr(rel, 'malformed-url', `Malformed link href ${JSON.stringify(attrs.href)}`);
        continue;
      }
      const matched = lookupRoute(res.path, routeSet, redirectMatchers);
      if (!matched) {
        addErr(rel, 'broken-link', `Broken internal link ${JSON.stringify(attrs.href)} (resolved ${res.path})`);
        continue;
      }
      if (res.fragment && matched !== '__redirect__' && idsByRoute.has(matched)) {
        let frag = res.fragment;
        try { frag = decodeURIComponent(frag); } catch {}
        if (!idsByRoute.get(matched).has(frag)) {
          const msg = `Missing fragment #${frag} on ${matched} (linked as ${JSON.stringify(attrs.href)})`;
          if (strictFragments) addErr(rel, 'broken-fragment', msg);
          else addWarn(rel, 'broken-fragment', msg);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    counts: {
      html_pages: pageRecords.length,
      alias_pages: aliasCount,
      search_files: searchFiles,
      errors: errors.length,
      warnings: warnings.length,
    },
    errors,
    warnings,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = await verifyBuild({
    root: process.cwd(),
    publicDir: args.dir,
    baseUrl: args.baseUrl,
    strictFragments: args.strictFragments,
  });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const c = result.counts;
    console.log(`Build verification (${args.dir}): ${c.html_pages} pages, ${c.alias_pages} aliases, ${c.search_files} search files`);
    console.log(`Errors: ${c.errors}, Warnings: ${c.warnings}`);
    for (const e of result.errors.slice(0, 40)) {
      console.log(`  [ERROR] ${e.file} (${e.rule}): ${e.message}`);
    }
    if (result.errors.length > 40) console.log(`  ... and ${result.errors.length - 40} more errors`);
    for (const w of result.warnings.slice(0, 20)) {
      console.log(`  [WARN] ${w.file} (${w.rule}): ${w.message}`);
    }
    if (result.warnings.length > 20) console.log(`  ... and ${result.warnings.length - 20} more warnings`);
  }
  if (!result.ok) process.exit(1);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Error verifying build:', err);
    process.exit(1);
  });
}

module.exports = { verifyBuild, parseTagAttrs, resolveInternalUrl };
