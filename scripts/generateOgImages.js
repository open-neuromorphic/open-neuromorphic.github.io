"use strict";

const puppeteer = require('puppeteer');
const { join, relative, isAbsolute, sep } = require('path');
const { readFile, writeFile, unlink } = require('fs/promises');
const { pathExists } = require('./lib/utils');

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

async function buildFontStyleTag() {
  const b64Cache = new Map();
  const rules = [];
  for (const font of LOCAL_FONTS) {
    const filePath = join(FONTS_DIR, font.file);
    if (!(await pathExists(filePath))) continue;
    if (!b64Cache.has(font.file)) {
      b64Cache.set(font.file, (await readFile(filePath)).toString('base64'));
    }
    rules.push(
      `@font-face { font-family: "${font.family}"; font-style: normal; font-weight: ${font.weight}; `
      + `font-display: block; src: url("data:font/woff2;base64,${b64Cache.get(font.file)}") format("woff2"); }`
    );
  }
  return rules.length > 0 ? `<style>${rules.join('\n')}</style>` : '';
}

function buildSpeakerHtml(speakers, isYoutube) {
  const withPhotos = speakers.filter(s => s.imageUri);
  const withoutPhotos = speakers.filter(s => !s.imageUri);

  if (!isYoutube) {
    return speakers.map((s) => {
      const avatarHtml = s.imageUri
        ? `<img src="${s.imageUri}" class="speaker-img" />`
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
      return `<div class="speaker-item" style="min-width: ${size}; max-width: calc(${size} + ${pad});"><div class="speaker-avatar-wrap"><img src="${s.imageUri}" class="speaker-img" style="width: ${size}; height: ${size};" />${pill}</div><div class="speaker-name" style="font-size: ${font};">${escapeHtml(s.name)}</div></div>`;
    }).join('');
    html += `</div>`;
  }

  if (withoutPhotos.length > 0) {
    const allAreHosts = withoutPhotos.every(s => s.isHost);
    const heading = allAreHosts ? 'Hosted by' : (count > 0 ? 'With' : 'Speakers');
    html += `<div class="speakers-without-photos"><h3 class="other-speakers-title">${heading}:</h3><ul class="other-speakers-list">${withoutPhotos.map(s => `<li>${escapeHtml(s.name)}${s.isHost && !allAreHosts ? ` (${escapeHtml(s.role || 'Host')})` : ''}</li>`).join('')}</ul></div>`;
  }
  return html;
}

async function waitForPageReady(page) {
  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready;
    await Promise.all(Array.from(document.images, (img) => img.decode().catch(() => {})));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function generateImages() {
  console.log('Starting OG Image Generation...');
  if (!(await pathExists(INPUT_JSON_PATH))) throw new Error('Data file missing.');

  const contents = {
    default: await readFile(TEMPLATES.default, 'utf8'),
    event: await readFile(TEMPLATES.event, 'utf8'),
    youtube: await readFile(TEMPLATES.youtube, 'utf8'),
  };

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
      if (await pathExists(out.path) && cachedHash === pData.finalHash) {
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
  if (tasks.length > 0) {
    const fontStyleTag = await buildFontStyleTag();
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });
    try {
      const page = await browser.newPage();
      let curW = 0;
      let curH = 0;
      let defaultLoaded = false;

      for (const { pData, out, relKey } of tasks) {
        if (out.width !== curW || out.height !== curH) {
          await page.setViewport({ width: out.width, height: out.height });
          curW = out.width;
          curH = out.height;
        }

        if (out.template === 'default' && defaultLoaded) {
          await page.evaluate(async (title, desc) => {
            const t = document.querySelector('.title');
            const d = document.querySelector('.description');
            if (t) t.textContent = title;
            if (d) d.textContent = desc;
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          }, pData.title || '', pData.description || '');
        } else {
          let html = contents[out.template]
            .replaceAll('<!-- FONT_FACES_STYLE -->', fontStyleTag)
            .replaceAll('LOGO_SRC', jsonData.logoDataUri)
            .replaceAll('BACKGROUND_URL', jsonData.backgroundDataUri || '')
            .replaceAll('PAGE_TITLE', escapeHtml(pData.title))
            .replaceAll('PAGE_DESCRIPTION', escapeHtml(pData.description || ''));

          if (out.template !== 'default') {
            html = html
              .replaceAll('<!-- SPEAKERS_HTML will be injected here -->', buildSpeakerHtml(pData.speakers || [], out.template === 'youtube'))
              .replaceAll('<!-- SPEAKER_IMAGES_HTML will be injected here -->', buildSpeakerHtml(pData.speakers || [], false))
              .replaceAll('EVENT_DATE', pData.eventDate || '')
              .replaceAll('EVENT_TIME', pData.eventTime || '');
            defaultLoaded = false;
          } else {
            defaultLoaded = true;
          }

          await page.setContent(html, { waitUntil: 'domcontentloaded' });
          await waitForPageReady(page);
        }

        await page.screenshot({ path: out.path, type: 'jpeg', quality: 90 });
        successCount++;
        newCache[relKey] = pData.finalHash;
      }
    } finally {
      await browser.close();
    }
  }

  for (const staleKey of Object.keys(oldCache)) {
    const normalizedKey = isAbsolute(staleKey) ? toRelKey(staleKey) : staleKey;
    const diskPath = isAbsolute(staleKey) ? staleKey : join(PROJECT_ROOT, staleKey);
    if (!(normalizedKey in newCache) && (await pathExists(diskPath))) {
      try { await unlink(diskPath); } catch {}
    }
  }

  await writeFile(CACHE_MANIFEST_PATH, JSON.stringify(newCache, null, 2));
  console.log(`Generated: ${successCount}, Skipped: ${skippedCount}.`);
}

generateImages().catch(err => { console.error('Error:', err); process.exit(1); });
