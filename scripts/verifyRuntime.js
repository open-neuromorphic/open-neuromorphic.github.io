#!/usr/bin/env node
"use strict";

const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const mimeTypes = require('mime-types');
const { pathExists } = require('./lib/utils');
const { launchHeadlessBrowser } = require('./ensureChrome');

function parseArgs(argv) {
  let dir = 'public';
  let basePath = '';
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--dir' && argv[i + 1]) dir = argv[++i];
    else if (a.startsWith('--dir=')) dir = a.slice('--dir='.length);
    else if (a === '--base-path' && argv[i + 1]) basePath = argv[++i];
    else if (a.startsWith('--base-path=')) basePath = a.slice('--base-path='.length);
  }
  return { dir, basePath, json };
}

function normalizeBasePath(raw) {
  const s = String(raw || '/').trim();
  if (!s || s === '/') return '/';
  const withLead = s.startsWith('/') ? s : `/${s}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

async function detectBasePath(pubRoot) {
  const graphPath = path.join(pubRoot, 'graph.json');
  if (await pathExists(graphPath)) {
    try {
      const g = JSON.parse(await fs.readFile(graphPath, 'utf8'));
      if (g && g.site && g.site.url) {
        return normalizeBasePath(new URL(g.site.url).pathname);
      }
    } catch {}
  }
  return '/';
}

async function findFirstMatchingRoute(pubRoot, subDir, predicate) {
  const startDir = subDir ? path.join(pubRoot, subDir) : pubRoot;
  if (!(await pathExists(startDir))) return null;
  const skipDirs = new Set(['_search', 'css', 'js', 'fonts', 'images', 'plugins']);

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) {
      if (e.isDirectory()) {
        if (!subDir && skipDirs.has(e.name)) continue;
        const found = await walk(path.join(dir, e.name));
        if (found) return found;
      } else if (e.name === 'index.html') {
        const full = path.join(dir, e.name);
        const relDir = path.relative(pubRoot, dir).split(path.sep).join('/');
        if (!relDir && subDir) continue;
        const html = await fs.readFile(full, 'utf8');
        if (predicate(relDir, html)) {
          return relDir ? `${relDir}/` : '';
        }
      }
    }
    return null;
  }

  return walk(startDir);
}

async function startMountedServer(pubRoot, basePath) {
  const rootPrefix = pubRoot.endsWith(path.sep) ? pubRoot : pubRoot + path.sep;
  const trimmedBase = basePath === '/' ? '' : basePath.slice(0, -1);

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);

      if (trimmedBase) {
        if (pathname === trimmedBase) {
          res.writeHead(302, { Location: basePath });
          res.end();
          return;
        }
        if (!pathname.startsWith(basePath)) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end(`Not found outside basePath ${basePath}: ${pathname}`);
          return;
        }
        pathname = pathname.slice(trimmedBase.length);
      }

      const rel = pathname.replace(/^\/+/, '');
      let candidate = rel ? path.resolve(pubRoot, rel) : path.join(pubRoot, 'index.html');
      if (candidate !== pubRoot && !candidate.startsWith(rootPrefix)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let stat = null;
      try { stat = await fs.stat(candidate); } catch {}
      if (stat && stat.isDirectory()) {
        candidate = path.join(candidate, 'index.html');
        try { stat = await fs.stat(candidate); } catch { stat = null; }
      }
      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end(`Not found: ${pathname}`);
        return;
      }

      const buf = await fs.readFile(candidate);
      const mime = mimeTypes.contentType(path.extname(candidate)) || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime, 'Content-Length': buf.length });
      res.end(buf);
    } catch (err) {
      res.writeHead(500);
      res.end(err.message);
    }
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise((r) => server.close(r)),
  };
}

async function verifyRuntime({ root = process.cwd(), publicDir = 'public', basePathOverride = '' } = {}) {
  const pubRoot = path.isAbsolute(publicDir) ? publicDir : path.join(root, publicDir);
  if (!(await pathExists(pubRoot))) {
    return {
      ok: false,
      basePath: '/',
      routes: [],
      errors: [{ route: publicDir, rule: 'missing-public', message: `Directory not found: ${pubRoot}` }],
    };
  }

  const basePath = basePathOverride ? normalizeBasePath(basePathOverride) : await detectBasePath(pubRoot);
  const lightboxRel = await findFirstMatchingRoute(
    pubRoot,
    'blog',
    (rel, html) => Boolean(rel) && /class\s*=\s*(?:"[^"]*\bglightbox\b[^"]*"|'[^']*\bglightbox\b[^']*'|glightbox\b)/.test(html)
  ) || await findFirstMatchingRoute(
    pubRoot,
    '',
    (rel, html) => Boolean(rel) && /class\s*=\s*(?:"[^"]*\bglightbox\b[^"]*"|'[^']*\bglightbox\b[^']*'|glightbox\b)/.test(html)
  );
  const workshopRel = await findFirstMatchingRoute(
    pubRoot,
    'workshops',
    (rel, html) => rel.split('/').length >= 2 && !/http-equiv\s*=\s*["']?refresh/i.test(html)
  );

  const checks = [
    { name: 'homepage', route: basePath, action: 'home' },
    { name: 'neuromorphic-hub', route: `${basePath}neuromorphic-computing/` },
    { name: 'hardware', route: `${basePath}neuromorphic-computing/hardware/` },
    { name: 'hardware-detail', route: `${basePath}neuromorphic-computing/hardware/loihi-2-intel/` },
    { name: 'software', route: `${basePath}neuromorphic-computing/software/` },
    { name: 'contributors', route: `${basePath}contributors/`, action: 'contributors' },
    { name: 'workshops-list', route: `${basePath}workshops/`, action: 'workshops' },
    { name: 'mission-board', route: `${basePath}getting-involved/solving-neuromorphic-computings-key-challenges/`, action: 'mission-board' },
  ];
  if (lightboxRel) checks.push({ name: 'lightbox', route: `${basePath}${lightboxRel}`, action: 'lightbox' });
  if (workshopRel) checks.push({ name: 'workshop', route: `${basePath}${workshopRel}` });

  const server = await startMountedServer(pubRoot, basePath);
  const browser = await launchHeadlessBrowser();
  const errors = [];
  const routeResults = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    let activeRoute = '';
    const record = (rule, message) => errors.push({ route: activeRoute, rule, message });

    page.on('pageerror', (err) => record('pageerror', err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (/ERR_CONNECTION_REFUSED|favicon\.ico/i.test(text) && !text.includes(server.origin)) return;
        record('console-error', text);
      }
    });
    page.on('response', (res) => {
      const url = res.url();
      if (url.startsWith(server.origin) && res.status() >= 400) {
        record('http-error', `${res.status()} ${url.slice(server.origin.length)}`);
      }
    });

    for (const check of checks) {
      activeRoute = check.route;
      const errStart = errors.length;
      const detail = {};

      await page.goto(`${server.origin}${check.route}`, { waitUntil: 'networkidle0', timeout: 30000 });

      if (check.action === 'home') {
        const themeCheck = await page.evaluate(() => {
          const btn = document.getElementById('theme-switcher-btn');
          if (!btn) return { ok: false, reason: '#theme-switcher-btn missing' };
          const beforeDark = document.documentElement.classList.contains('dark');
          btn.click();
          const afterDark = document.documentElement.classList.contains('dark');
          const afterAria = btn.getAttribute('aria-pressed');
          btn.click();
          return {
            ok: beforeDark !== afterDark && afterAria === String(afterDark),
            beforeDark,
            afterDark,
            afterAria,
          };
        });
        detail.themeToggle = themeCheck;
        if (!themeCheck.ok) record('theme-toggle', JSON.stringify(themeCheck));

        await page.waitForSelector('[data-target="search-modal"]', { timeout: 5000 });
        await page.click('[data-target="search-modal"]');
        await page.waitForSelector('#search-input', { visible: true, timeout: 5000 });
        await page.type('#search-input', 'spiking');
        await page.waitForFunction(
          () => document.querySelectorAll('a.search-result-link').length > 0,
          { timeout: 15000 }
        );
        detail.searchResults = await page.evaluate(
          () => document.querySelectorAll('a.search-result-link').length
        );
        const initialActive = await page.evaluate(() => ({
          descendant: document.getElementById('search-input')?.getAttribute('aria-activedescendant'),
          firstSelected: document.querySelector('a.search-result-link')?.getAttribute('aria-selected'),
        }));
        await page.keyboard.press('ArrowDown');
        const afterDown = await page.evaluate(
          () => document.getElementById('search-input')?.getAttribute('aria-activedescendant')
        );
        await page.keyboard.press('ArrowUp');
        const afterUp = await page.evaluate(
          () => document.getElementById('search-input')?.getAttribute('aria-activedescendant')
        );
        const searchKeyboardOk =
          initialActive.descendant === 'search-result-0' &&
          initialActive.firstSelected === 'true' &&
          (detail.searchResults < 2 || afterDown === 'search-result-1') &&
          afterUp === 'search-result-0';
        detail.searchKeyboard = { ok: searchKeyboardOk, initialActive, afterDown, afterUp };
        if (!searchKeyboardOk) record('search-keyboard', JSON.stringify(detail.searchKeyboard));

        await page.evaluate(() => {
          const input = document.getElementById('search-input');
          input.value = '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.type('#search-input', 'fugu');
        await page.waitForFunction(
          () => {
            const first = document.querySelector('a.search-result-link');
            return first && /fugu/i.test(first.textContent || first.getAttribute('href') || '');
          },
          { timeout: 15000 }
        );
        const expectedHref = await page.evaluate(
          () => document.querySelector('a.search-result-link')?.href || ''
        );
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 }),
          page.keyboard.press('Enter'),
        ]);
        const enterNavOk = Boolean(expectedHref) && page.url() === expectedHref;
        detail.searchEnterNav = { ok: enterNavOk, expectedHref, actualUrl: page.url() };
        if (!enterNavOk) record('search-enter-nav', JSON.stringify(detail.searchEnterNav));
        await page.goto(`${server.origin}${check.route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      } else if (check.action === 'contributors') {
        const hasFilter = await page.$('.contrib-filter-btn');
        if (hasFilter) {
          await hasFilter.click();
          detail.filterClicked = true;
        } else {
          detail.filterClicked = false;
        }
      } else if (check.action === 'workshops') {
        await page.waitForSelector('#event-directory', { timeout: 5000 });
        const initialCards = await page.evaluate(
          () => document.querySelectorAll('#event-grid [data-event-card]:not(.hidden)').length
        );
        await page.click('#event-directory [data-event-layer-btn="layer-01"]');
        const afterFilter = await page.evaluate(() => ({
          visible: document.querySelectorAll('#event-grid [data-event-card]:not(.hidden)').length,
          featuredHidden: Boolean(document.getElementById('event-featured-strip')?.classList.contains('hidden')),
          search: window.location.search,
        }));
        await page.click('#event-clear-btn');
        const afterReset = await page.evaluate(
          () => document.querySelectorAll('#event-grid [data-event-card]:not(.hidden)').length
        );
        const workshopsFilterOk = initialCards > 0 && afterFilter.visible > 0
          && afterFilter.visible < initialCards && afterFilter.featuredHidden
          && afterFilter.search.includes('layer=layer-01') && afterReset === initialCards;
        detail.workshopsFilter = { ok: workshopsFilterOk, initialCards, afterFilter, afterReset };
        if (!workshopsFilterOk) record('workshops-filter', JSON.stringify(detail.workshopsFilter));
      } else if (check.action === 'mission-board') {
        await page.waitForSelector('#mission-board-directory', { timeout: 5000 });
        await page.waitForSelector('#mission-board-controls', { timeout: 5000 });
        const initialCards = await page.evaluate(
          () => document.querySelectorAll('#mission-board-directory [data-project-card]:not(.hidden)').length
        );
        await page.click('#mission-board-controls [data-mission-scope="collab"]');
        const afterScope = await page.evaluate(() => {
          const visible = Array.from(
            document.querySelectorAll('#mission-board-directory [data-project-card]:not(.hidden)')
          );
          return {
            count: visible.length,
            allCollab: visible.every((el) => el.dataset.collab === 'true'),
            clearVisible: !document.getElementById('mission-clear-btn')?.classList.contains('hidden'),
            search: window.location.search,
          };
        });
        await page.click('#mission-clear-btn');
        const afterScopeReset = await page.evaluate(() => ({
          count: document.querySelectorAll('#mission-board-directory [data-project-card]:not(.hidden)').length,
          search: window.location.search,
        }));
        const firstTagBtn = await page.$('#mission-tag-filters [data-mission-tag]');
        let tagFilterOk = true;
        if (firstTagBtn) {
          await firstTagBtn.click();
          const afterTag = await page.evaluate(() => ({
            count: document.querySelectorAll('#mission-board-directory [data-project-card]:not(.hidden)').length,
            clearVisible: !document.getElementById('mission-clear-btn')?.classList.contains('hidden'),
            search: window.location.search,
          }));
          await page.click('#mission-clear-btn');
          const afterTagReset = await page.evaluate(() => ({
            count: document.querySelectorAll('#mission-board-directory [data-project-card]:not(.hidden)').length,
            search: window.location.search,
          }));
          tagFilterOk = afterTag.count > 0 && afterTag.clearVisible
            && afterTag.search.includes('tag=')
            && afterTagReset.count === initialCards
            && !afterTagReset.search.includes('tag=');
        }
        const missionOk = initialCards > 0
          && afterScope.count > 0
          && afterScope.count <= initialCards
          && afterScope.allCollab
          && afterScope.clearVisible
          && afterScope.search.includes('scope=collab')
          && afterScopeReset.count === initialCards
          && !afterScopeReset.search.includes('scope=')
          && tagFilterOk;
        detail.missionBoard = { ok: missionOk, initialCards, afterScope, afterScopeReset, tagFilterOk };
        if (!missionOk) record('mission-board-filter', JSON.stringify(detail.missionBoard));
      } else if (check.action === 'lightbox') {
        await page.waitForSelector('.glightbox', { timeout: 5000 });
        await page.evaluate(async () => {
          const el = document.querySelector('.glightbox');
          if (!el) return;
          el.scrollIntoView({ block: 'center' });
          const img = el.querySelector('img');
          if (img && !img.complete) {
            await new Promise((r) => {
              img.addEventListener('load', r, { once: true });
              img.addEventListener('error', r, { once: true });
              setTimeout(r, 5000);
            });
          }
          el.click();
        });
        await page.waitForSelector('#lb-overlay.lb-open', { timeout: 5000 });
        await page.click('#lb-close');
        await page.waitForFunction(
          () => {
            const el = document.getElementById('lb-overlay');
            return !el || !el.classList.contains('lb-open');
          },
          { timeout: 5000 }
        );
        detail.lightboxRoundTrip = true;
      }

      await page.setViewport({ width: 390, height: 844 });
      const overflow = await page.evaluate(() => ({
        vw: document.documentElement.clientWidth,
        sw: document.documentElement.scrollWidth,
      }));
      detail.mobileOverflow = overflow.sw > overflow.vw + 1;
      if (detail.mobileOverflow) {
        record('mobile-overflow', `scrollWidth ${overflow.sw} > clientWidth ${overflow.vw} at 390px`);
      }
      await page.setViewport({ width: 1280, height: 900 });

      routeResults.push({
        name: check.name,
        route: check.route,
        ok: errors.length === errStart,
        detail,
      });
    }
  } catch (err) {
    errors.push({ route: 'runner', rule: 'exception', message: err.message });
  } finally {
    await browser.close();
    await server.close();
  }

  return {
    ok: errors.length === 0,
    basePath,
    routes: routeResults,
    errors,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = await verifyRuntime({
    root: process.cwd(),
    publicDir: args.dir,
    basePathOverride: args.basePath,
  });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Runtime verification (${args.dir}, basePath=${result.basePath}): ${result.routes.length} routes checked`);
    for (const r of result.routes) {
      const tag = r.ok ? 'PASS' : 'FAIL';
      const extra = Object.keys(r.detail || {}).length ? ` ${JSON.stringify(r.detail)}` : '';
      console.log(`  [${tag}] ${r.name} (${r.route})${extra}`);
    }
    console.log(`Errors: ${result.errors.length}`);
    for (const e of result.errors) {
      console.log(`  [ERROR] ${e.route} (${e.rule}): ${e.message}`);
    }
  }
  if (!result.ok) process.exit(1);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Error verifying runtime:', err);
    process.exit(1);
  });
}

module.exports = { verifyRuntime, normalizeBasePath };
