/* jshint node: true */
/* jshint esversion: 8 */
"use strict";

const { join, dirname, basename } = require('path');
const { readFile, mkdir, writeFile } = require('fs/promises');
const crypto = require('crypto');
const toml = require('@iarna/toml');
const {
  HOST_ROLE_RE,
  TZ_IANA_MAP,
  toPosixRel,
  pathExists,
  findMarkdownFiles,
  parseFrontMatter,
  getCascadedType,
  loadContributors,
  loadEventTypes,
} = require('./lib/utils');

const PROJECT_ROOT = process.cwd();
const CONTENT_ROOT_DIR = join(PROJECT_ROOT, 'content');
const STATIC_DIR = join(PROJECT_ROOT, 'static');
const ASSETS_DIR = join(PROJECT_ROOT, 'assets');
const TMP_DIR = join(PROJECT_ROOT, 'tmp');
const OUTPUT_JSON_PATH = join(TMP_DIR, 'ogImageData.json');
const OUTPUT_FORMAT = 'jpg';
const LOGO_REL_PATH = 'assets/images/ONM-logo.png';
const BACKGROUND_REL_PATH = 'assets/images/ONM.png';
const OG_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'template.html');
const EVENT_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'event-template.html');
const YOUTUBE_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'youtube-thumbnail-template.html');
const DEFAULT_HOMEPAGE_TITLE = "Advancing Neuromorphic Computing, Together.";
const DEFAULT_HOMEPAGE_DESCRIPTION = "Open Neuromorphic is a global community fostering education, research, and open-source collaboration in brain-inspired AI and hardware.";
const SIZES = [
  { width: 1200, height: 630, suffix: '16x9' },
  { width: 1200, height: 900, suffix: '4x3' },
  { width: 1080, height: 1080, suffix: '1x1' },
];
const EVENT_SIZE = { width: 1280, height: 1600, suffix: 'portrait' };
const MULTI_RATIO_TYPES = new Set([
  'blog', 'workshops', 'student-talks', 'hacking-hours',
  'neuromorphic-hardware', 'neuromorphic-software',
  'research', 'research-papers', 'getting-involved',
]);

async function ensureDir(dirPath) {
  try {
    await mkdir(dirPath, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

function createHash(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

const fileHashCache = new Map();

function getFileHash(absPath) {
  if (!absPath) return Promise.resolve(null);
  if (!fileHashCache.has(absPath)) {
    fileHashCache.set(absPath, (async () => {
      try {
        if (!(await pathExists(absPath))) return null;
        return createHash(await readFile(absPath));
      } catch (err) {
        console.error(`Error hashing image file at ${absPath}: ${err.message}`);
        return null;
      }
    })());
  }
  return fileHashCache.get(absPath);
}

let contributorByKey;

async function resolveContributor(authorRef) {
  if (!authorRef) return { name: '', imagePath: null };
  if (!contributorByKey) {
    ({ byKey: contributorByKey } = await loadContributors(CONTENT_ROOT_DIR));
  }
  const key = String(authorRef).toLowerCase().trim();
  return contributorByKey.get(key) || { name: String(authorRef).trim(), imagePath: null };
}

function toDateValue(raw) {
  if (raw instanceof Date) return raw;
  if (typeof raw === 'string' || typeof raw === 'number') return new Date(raw);
  return new Date(NaN);
}

function parseOffsetMinutes(raw) {
  if (raw instanceof Date || typeof raw !== 'string') return null;
  if (raw.endsWith('Z')) return 0;
  const match = raw.match(/([+-])(\d{2}):(\d{2})$/);
  if (!match) return null;
  const sign = match[1] === '-' ? -1 : 1;
  return sign * (parseInt(match[2], 10) * 60 + parseInt(match[3], 10));
}

function formatWithZone(date, options, ianaTz, offsetMinutes) {
  if (ianaTz) return new Intl.DateTimeFormat('en-US', { ...options, timeZone: ianaTz }).format(date);
  if (offsetMinutes !== null) {
    const shifted = new Date(date.getTime() + offsetMinutes * 60000);
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(shifted);
  }
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(date);
}

function processEventDates(fm) {
  let isUpcoming = false;
  let eventDateStr = '';
  let eventTimeStr = '';

  const startDatetime = fm['start_datetime'];
  const endDatetime = fm['end_datetime'];
  const timeZone = fm['time_zone'];
  const fmDate = fm['date'];

  const tz = timeZone ? String(timeZone).trim() : '';
  const ianaTz = tz ? (TZ_IANA_MAP[tz] || null) : null;

  if (startDatetime) {
    const startDt = toDateValue(startDatetime);
    const endDt = endDatetime ? toDateValue(endDatetime) : startDt;
    if (!Number.isNaN(startDt.getTime()) && !Number.isNaN(endDt.getTime())) {
      isUpcoming = endDt.getTime() > Date.now();
      if (isUpcoming) {
        const startOffset = parseOffsetMinutes(startDatetime);
        const endOffset = parseOffsetMinutes(endDatetime || startDatetime);
        eventDateStr = formatWithZone(startDt, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }, ianaTz, startOffset);
        const sTime = formatWithZone(startDt, { hour: 'numeric', minute: '2-digit', hour12: true }, ianaTz, startOffset);
        const eTime = formatWithZone(endDt, { hour: 'numeric', minute: '2-digit', hour12: true }, ianaTz, endOffset);
        let tzLabel = tz;
        if (!tzLabel && typeof startDatetime === 'string') {
          const match = startDatetime.match(/([+-]\d{2}:\d{2}|Z)$/);
          tzLabel = match ? match[1].replace('Z', 'UTC') : '';
        }
        eventTimeStr = sTime === eTime ? `${sTime} ${tzLabel}`.trim() : `${sTime} - ${eTime} ${tzLabel}`.trim();
      }
    }
  } else if (fmDate) {
    const fallbackDate = toDateValue(fmDate);
    isUpcoming = !Number.isNaN(fallbackDate.getTime()) && fallbackDate.getTime() > Date.now();
    if (isUpcoming) {
      eventDateStr = new Intl.DateTimeFormat(
        'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
      ).format(fallbackDate);
    }
  }

  return { isUpcoming, eventDateStr, eventTimeStr };
}

async function processMarkdownFile(mdFile, globalHash, outputData, indexCache, eventTypes) {
  const fileName = basename(mdFile);
  if (fileName !== 'index.md' && fileName !== '_index.md') return;
  const pageDirectory = dirname(mdFile);
  try {
    const fm = parseFrontMatter(await readFile(mdFile, 'utf8'));
    if (fm['draft'] || fm['noindex'] || (fm['sitemap'] && fm['sitemap']['disable']) || !fm['title'] || !fm['description']) return;

    const relFromContent = toPosixRel(CONTENT_ROOT_DIR, mdFile);
    const pathParts = relFromContent.split('/');
    let contentType = fm['type'] ? String(fm['type']).trim() : '';
    if (!contentType) contentType = (await getCascadedType(mdFile, CONTENT_ROOT_DIR, indexCache)) || '';
    if (!contentType) {
      const matched = eventTypes.leafEventTypes.find((et) => relFromContent.startsWith(`${et.section}/`));
      if (matched) contentType = matched.id;
      else if (pathParts.length > 1) contentType = pathParts[0];
    }

    const isSingleEventPage = eventTypes.leafIds.has(contentType) && fileName === 'index.md';
    const targetSizes = MULTI_RATIO_TYPES.has(contentType) ? SIZES : [SIZES[0]];
    const pageOutputs = targetSizes.map(s => ({
      path: join(pageDirectory, `${basename(pageDirectory)}-og-${s.suffix}.${OUTPUT_FORMAT}`),
      width: s.width,
      height: s.height,
      template: 'default',
    }));
    const pageData = { title: fm['title'], description: fm['description'], outputs: pageOutputs };
    let contentToHash = fm['title'] + fm['description'];

    if (isSingleEventPage) {
      const og16x9 = pageOutputs.find(o => o.path.endsWith('-og-16x9.jpg'));
      if (og16x9) {
        og16x9.template = 'youtube';
        og16x9.width = 1280;
        og16x9.height = 720;
      }

      const { isUpcoming, eventDateStr, eventTimeStr } = processEventDates(fm);
      pageData.eventDate = eventDateStr;
      pageData.eventTime = eventTimeStr;
      pageData.speakers = [];

      const seenSpeakerKeys = new Set();
      const appendSpeaker = async (ref, isHost, roleLabel) => {
        const rawKey = String(ref || '').toLowerCase().trim();
        if (!rawKey || seenSpeakerKeys.has(rawKey)) return;
        const resolved = await resolveContributor(ref);
        const nameKey = String(resolved.name || '').toLowerCase().trim();
        if (nameKey && seenSpeakerKeys.has(nameKey)) return;
        seenSpeakerKeys.add(rawKey);
        if (nameKey) seenSpeakerKeys.add(nameKey);
        const imageHash = resolved.imagePath ? await getFileHash(resolved.imagePath) : null;
        pageData.speakers.push({
          name: resolved.name,
          imagePath: resolved.imagePath && imageHash ? toPosixRel(PROJECT_ROOT, resolved.imagePath) : null,
          imageHash,
          isHost: Boolean(isHost),
          role: roleLabel || '',
        });
      };

      const authors = Array.isArray(fm['author'])
        ? fm['author']
        : (fm['author'] ? [fm['author']] : []);

      for (const authorRef of authors) {
        await appendSpeaker(authorRef, false, '');
      }

      const credits = Array.isArray(fm['production_credits']) ? fm['production_credits'] : [];
      for (const credit of credits) {
        if (!credit || typeof credit !== 'object') continue;
        const roleStr = String(credit.role || '').trim();
        if (!HOST_ROLE_RE.test(roleStr)) continue;
        const ref = credit.slug || credit.name;
        if (!ref) continue;
        const normalizedRole = /co-?host/i.test(roleStr) ? 'Co-Host' : 'Host';
        await appendSpeaker(ref, true, normalizedRole);
      }

      if (isUpcoming) {
        pageOutputs.push({
          path: join(pageDirectory, `${basename(pageDirectory)}-og-${EVENT_SIZE.suffix}.${OUTPUT_FORMAT}`),
          width: EVENT_SIZE.width,
          height: EVENT_SIZE.height,
          template: 'event',
        });
      }
      const speakerHashPayload = pageData.speakers.map((s) => ({
        name: s.name,
        imageHash: s.imageHash,
        isHost: s.isHost,
        role: s.role,
      }));
      contentToHash += pageData.eventDate + pageData.eventTime + JSON.stringify(speakerHashPayload);
    }
    pageData.finalHash = createHash(contentToHash + globalHash);
    outputData.pages.push(pageData);
  } catch (err) {
    console.error(`Error processing ${mdFile}: ${err.message}`);
  }
}

async function collectData() {
  console.log('Collecting OG image data and calculating hashes...');
  await ensureDir(TMP_DIR);

  const logoAbs = join(PROJECT_ROOT, LOGO_REL_PATH);
  if (!(await pathExists(logoAbs))) {
    console.error(`Critical: Could not load logo from ${logoAbs}.`);
    process.exit(1);
  }
  const backgroundAbs = join(PROJECT_ROOT, BACKGROUND_REL_PATH);
  const hasBackground = await pathExists(backgroundAbs);

  const templateBuffer = await readFile(OG_TEMPLATE_PATH);
  const eventTemplateBuffer = await readFile(EVENT_TEMPLATE_PATH);
  const youTubeTemplateBuffer = await readFile(YOUTUBE_TEMPLATE_PATH);
  const logoBuffer = await readFile(logoAbs);
  const backgroundBuffer = hasBackground ? await readFile(backgroundAbs) : Buffer.alloc(0);

  const globalHash = createHash(Buffer.concat([templateBuffer, eventTemplateBuffer, youTubeTemplateBuffer, logoBuffer, backgroundBuffer]));

  const outputData = {
    globalHash,
    logoPath: LOGO_REL_PATH,
    backgroundPath: hasBackground ? BACKGROUND_REL_PATH : '',
    pages: [],
  };

  let homepageTitle = DEFAULT_HOMEPAGE_TITLE;
  let homepageDescription = DEFAULT_HOMEPAGE_DESCRIPTION;
  const paramsPath = join(PROJECT_ROOT, 'config', '_default', 'params.toml');
  if (await pathExists(paramsPath)) {
    try {
      const parsedParams = toml.parse(await readFile(paramsPath, 'utf8'));
      if (parsedParams && typeof parsedParams.homepageTitle === 'string' && parsedParams.homepageTitle.trim()) {
        homepageDescription = parsedParams.homepageTitle.trim();
      }
    } catch {}
  }

  const homepageOgDir = join(STATIC_DIR, 'images');
  await ensureDir(homepageOgDir);
  outputData.pages.push({
    title: homepageTitle,
    description: homepageDescription,
    outputs: SIZES.map(s => ({
      path: join(homepageOgDir, `og-image-${s.suffix}.${OUTPUT_FORMAT}`),
      width: s.width,
      height: s.height,
      template: 'default',
    })),
    finalHash: createHash(createHash(homepageTitle + homepageDescription) + globalHash),
  });

  const eventTypes = await loadEventTypes(PROJECT_ROOT);
  const markdownFiles = await findMarkdownFiles(CONTENT_ROOT_DIR);
  const indexCache = new Map();
  for (const mdFile of markdownFiles) {
    await processMarkdownFile(mdFile, globalHash, outputData, indexCache, eventTypes);
  }

  await writeFile(OUTPUT_JSON_PATH, JSON.stringify(outputData));
  console.log(`Data for ${outputData.pages.length} pages collected (${fileHashCache.size} unique speaker avatars hashed).`);
}

collectData().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
