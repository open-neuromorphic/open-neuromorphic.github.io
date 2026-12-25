"use strict";

const http = require('http');
const { join, relative, resolve, dirname, isAbsolute, sep } = require('path');
const { readFile, writeFile, unlink, rmdir } = require('fs/promises');
const mimeTypes = require('mime-types');
const { pathExists } = require('./lib/utils');
const { launchHeadlessBrowser } = require('./ensureChrome');

const PROJECT_ROOT = process.cwd();
const TMP_DIR = join(PROJECT_ROOT, 'tmp');
const FONTS_DIR = join(PROJECT_ROOT, 'static', 'fonts');
const TEMPLATES = {
  default: join(PROJECT_ROOT, 'assets', 'og-template', 'template.html'),
  event: join(PROJECT_ROOT, 'assets', 'og-template', 'event-template.html'),
  youtube: join(PROJECT_ROOT, 'assets', 'og-template', 'youtube-thumbnail-template.html'),
};
const LOCAL_FONTS = [
  { family: 'Inter', weight: 400, file: 'inter-v19-latin-regular.woff2' },
  { family: 'Inter', weight: 500, file: 'inter-v19-latin-500.woff2' },
  { family: 'Inter', weight: 700, file: 'inter-v19-latin-700.woff2' },
  { family: 'Inter', weight: 800, file: 'inter-v19-latin-700.woff2' },
  { family: 'Roboto Slab', weight: 700, file: 'roboto-slab-v35-latin-700.woff2' },
];
const INPUT_JSON_PATH = join(TMP_DIR, 'ogImageData.json');
const CACHE_MANIFEST_PATH = join(TMP_DIR, 'og-cache-manifest.json');

function toRelKey(targetPath) {
  return relative(PROJECT_ROOT, targetPath).split(sep).join('/');
}

function escapeHtml(str) {
  return (str || '').toString()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getInitials(name) {
  const cleaned = String(name || '').replace(/^(?:dr|prof|mr|ms|mrs)\.?\s+/i, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = Array.from(words[0])[0] || '';
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] || '') : '';
  return (first + last).toUpperCase();
}

function resolveSpeakerSrc(speaker) {
  if (speaker && speaker.imagePath) return `/${speaker.imagePath.replace(/^\/+/, '')}`;
  if (speaker && speaker.imageUri) return speaker.imageUri;
  return '';
}

async function buildFontStyleTag() {
  const rules = [];
  for (const font of LOCAL_FONTS) {
    const filePath = join(FONTS_DIR, font.file);
    if (!(await pathExists(filePath))) continue;
    rules.push(
      `@font-face { font-family: "${font.family}"; font-style: normal; font-weight: ${font.weight}; `
      + `font-display: block; src: url("/static/fonts/${font.file}") format("woff2"); }`
    );
  }
  return rules.length > 0 ? `<style>${rules.join('\n')}</style>` : '';
}

function buildSpeakerHtml(speakers, isYoutube) {
  const normalized = (speakers || []).map((s) => ({ ...s, src: resolveSpeakerSrc(s) }));
  const withPhotos = normalized.filter((s) => s.src);
  const withoutPhotos = normalized.filter((s) => !s.src);

  if (!isYoutube) {
    return normalized.map((s) => {
      const avatarHtml = s.src
        ? `<img src="${escapeHtml(s.src)}" class="speaker-img" />`
        : `<div class="speaker-img speaker-avatar-fallback">${escapeHtml(getInitials(s.name))}</div>`;
      const pill = s.isHost
        ? `<span class="speaker-role-pill">${escapeHtml(s.role || 'Host')}</span>`
        : '';
      return `<div class="speaker-item"><div class="speaker-avatar-wrap">${avatarHtml}${pill}</div><div class="speaker-name">${escapeHtml(s.name)}</div></div>`;
    }).join('');
  }

  const count = withPhotos.length;
  let size = '160px', font = '24px', gap = '25px', pad = '48px';
  if (count >= 10) { size = '84px'; font = '15px'; gap = '10px'; pad = '18px'; }
  else if (count >= 8) { size = '96px'; font = '16px'; gap = '12px'; pad = '20px'; }
  else if (count === 7) { size = '112px'; font = '18px'; gap = '14px'; pad = '24px'; }
  else if (count >= 5) { size = '130px'; font = '20px'; gap = '18px'; pad = '32px'; }

  let html = '';
  if (count > 0) {
    html += `<div class="speakers-container" style="gap: ${gap};">`;
    html += withPhotos.map((s) => {
      const pill = s.isHost
        ? `<span class="speaker-role-pill">${escapeHtml(s.role || 'Host')}</span>`
        : '';
      return `<div class="speaker-item" style="min-width: ${size}; max-width: calc(${size} + ${pad});"><div class="speaker-avatar-wrap"><img src="${escapeHtml(s.src)}" class="speaker-img" style="width: ${size}; height: ${size};" />${pill}</div><div class="speaker-name" style="font-size: ${font};">${escapeHtml(s.name)}</div></div>`;
    }).join('');
    html += `</div>`;
  }

  if (withoutPhotos.length > 0) {
    const allAreHosts = withoutPhotos.every((s) => s.isHost);
    const heading = allAreHosts ? 'Hosted by' : (count > 0 ? 'With' : 'Speakers');
    html += `<div class="speakers-without-photos"><h3 class="other-speakers-title">${heading}:</h3><ul class="other-speakers-list">${withoutPhotos.map((s) => `<li>${escapeHtml(s.name)}${s.isHost && !allAreHosts ? ` (${escapeHtml(s.role || 'Host')})` : ''}</li>`).join('')}</ul></div>`;
  }
  return html;
}

async function startAssetServer(templateHtmls) {
  const fileCache = new Map();
  const rootPrefix = PROJECT_ROOT.endsWith(sep) ? PROJECT_ROOT : PROJECT_ROOT + sep;

  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const tplMatch = reqPath.match(/^\/__template\/(default|event|youtube)$/);
      if (tplMatch) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(templateHtmls[tplMatch[1]]);
        return;
      }

      const rel = reqPath.replace(/^\/+/, '');
      const target = resolve(PROJECT_ROOT, rel);
      if (!target.startsWith(rootPrefix)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let entry = fileCache.get(target);
      if (!entry) {
        if (!(await pathExists(target))) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const buf = await readFile(target);
        const mime = mimeTypes.lookup(target) || 'application/octet-stream';
        entry = { buf, mime };
        fileCache.set(target, entry);
      }

      res.writeHead(200, {
        'Content-Type': entry.mime,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': entry.buf.length,
      });
      res.end(entry.buf);
    } catch (err) {
      res.writeHead(500);
      res.end(err.message);
    }
  });

  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((res) => server.close(res)),
  };
}

async function generateImages() {
  const startedAt = Date.now();
  const force = process.argv.includes('--force');
  console.log(`Starting OG Image Generation${force ? ' (--force)' : ''}...`);
  if (!(await pathExists(INPUT_JSON_PATH))) throw new Error('Data file missing.');

  const jsonData = JSON.parse(await readFile(INPUT_JSON_PATH, 'utf8'));
  let oldCache = {};
  try { oldCache = JSON.parse(await readFile(CACHE_MANIFEST_PATH, 'utf8')); } catch {}
  const newCache = {};
  const tasks = [];
  let skippedCount = 0;

  for (const pData of jsonData.pages) {
    for (const out of pData.outputs || []) {
      const relKey = toRelKey(out.path);
      const cachedHash = oldCache[relKey] || oldCache[out.path];
      if (!force && (await pathExists(out.path)) && cachedHash === pData.finalHash) {
        skippedCount++;
        newCache[relKey] = pData.finalHash;
      } else {
        tasks.push({ pData, out, relKey });
      }
    }
  }

  tasks.sort((a, b) =>
    a.out.template.localeCompare(b.out.template)
    || a.out.width - b.out.width
    || a.out.height - b.out.height
  );

  let successCount = 0;
  let workerCount = 0;
  if (tasks.length > 0) {
    const fontStyleTag = await buildFontStyleTag();
    const logoSrc = jsonData.logoPath
      ? `/${jsonData.logoPath.replace(/^\/+/, '')}`
      : (jsonData.logoDataUri || '');
    const bgSrc = jsonData.backgroundPath
      ? `/${jsonData.backgroundPath.replace(/^\/+/, '')}`
      : (jsonData.backgroundDataUri || '');

    const rawTemplates = {
      default: await readFile(TEMPLATES.default, 'utf8'),
      event: await readFile(TEMPLATES.event, 'utf8'),
      youtube: await readFile(TEMPLATES.youtube, 'utf8'),
    };
    const templateHtmls = {};
    for (const [name, raw] of Object.entries(rawTemplates)) {
      templateHtmls[name] = raw
        .replaceAll('<!-- FONT_FACES_STYLE -->', fontStyleTag)
        .replaceAll('LOGO_SRC', logoSrc)
        .replaceAll('BACKGROUND_URL', bgSrc)
        .replaceAll('PAGE_TITLE', '')
        .replaceAll('PAGE_DESCRIPTION', '')
        .replaceAll('EVENT_DATE', '')
        .replaceAll('EVENT_TIME', '');
    }

    const assetServer = await startAssetServer(templateHtmls);
    const browser = await launchHeadlessBrowser();
    workerCount = Math.min(Math.max(1, Number(process.env.OG_CONCURRENCY) || 4), tasks.length);

    try {
      let nextIdx = 0;
      const runWorker = async () => {
        const page = await browser.newPage();
        let curTpl = '';
        let curW = 0;
        let curH = 0;

        try {
          while (true) {
            const idx = nextIdx++;
            if (idx >= tasks.length) break;
            const { pData, out, relKey } = tasks[idx];

            if (out.width !== curW || out.height !== curH) {
              await page.setViewport({ width: out.width, height: out.height });
              curW = out.width;
              curH = out.height;
            }

            if (out.template !== curTpl) {
              await page.goto(`${assetServer.baseUrl}/__template/${out.template}`, { waitUntil: 'load' });
              await page.evaluate(async () => {
                if (document.fonts) await document.fonts.ready;
              });
              curTpl = out.template;
            }

            const speakersHtml = out.template === 'default'
              ? ''
              : buildSpeakerHtml(pData.speakers || [], out.template === 'youtube');

            await page.evaluate(async (tpl, title, desc, evDate, evTime, spHtml) => {
              const t = document.querySelector('.title');
              if (t) t.textContent = title;

              if (tpl === 'default') {
                const d = document.querySelector('.description');
                if (d) d.textContent = desc;
              } else if (tpl === 'youtube') {
                const sp = document.querySelector('.speakers-section');
                if (sp) sp.innerHTML = spHtml;
              } else if (tpl === 'event') {
                const d = document.querySelector('.description');
                if (d) d.textContent = desc;
                const sc = document.querySelector('.speakers-container');
                if (sc) sc.innerHTML = spHtml;
                const ed = document.querySelector('.event-date');
                if (ed) ed.textContent = evDate;
                const et = document.querySelector('.event-details > div:nth-child(2)');
                if (et) et.textContent = evTime;
                if (typeof window.__applyEventSizing === 'function') window.__applyEventSizing();
              }

              await Promise.all(
                Array.from(document.images, (img) => (
                  img.complete && img.naturalWidth > 0 ? null : img.decode().catch(() => {})
                ))
              );
              await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            }, out.template, pData.title || '', pData.description || '', pData.eventDate || '', pData.eventTime || '', speakersHtml);

            await page.screenshot({
              path: out.path,
              type: 'jpeg',
              quality: 90,
              optimizeForSpeed: true,
              captureBeyondViewport: false,
            });
            successCount++;
            newCache[relKey] = pData.finalHash;
          }
        } finally {
          await page.close();
        }
      };

      await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    } finally {
      await browser.close();
      await assetServer.close();
    }
  }

  for (const staleKey of Object.keys(oldCache)) {
    const normalizedKey = isAbsolute(staleKey) ? toRelKey(staleKey) : staleKey;
    const diskPath = isAbsolute(staleKey) ? staleKey : join(PROJECT_ROOT, staleKey);
    if (!(normalizedKey in newCache) && (await pathExists(diskPath))) {
      try { await unlink(diskPath); } catch {}
      try { await rmdir(dirname(diskPath)); } catch {}
    }
  }

  await writeFile(CACHE_MANIFEST_PATH, JSON.stringify(newCache, null, 2));
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  console.log(`Generated: ${successCount}, Skipped: ${skippedCount} (${workerCount || 0} workers, ${elapsedSec}s).`);
}

generateImages().catch(err => { console.error('Error:', err); process.exit(1); });
