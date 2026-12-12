/* jshint node: true */
/* jshint esversion: 8 */
"use strict";

const { join, dirname, basename, sep, resolve } = require('path');
const { readFile, mkdir, writeFile } = require('fs/promises');
const mimeTypes = require('mime-types');
const crypto = require('crypto');
const matter = require('gray-matter');
const toml = require('@iarna/toml');
const { pathExists, findMarkdownFiles } = require('./lib/utils');

const PROJECT_ROOT = process.cwd();
const CONTENT_ROOT_DIR = join(PROJECT_ROOT, 'content');
const STATIC_DIR = join(PROJECT_ROOT, 'static');
const ASSETS_DIR = join(PROJECT_ROOT, 'assets');
const TMP_DIR = join(PROJECT_ROOT, 'tmp');
const OUTPUT_JSON_PATH = join(TMP_DIR, 'ogImageData.json');
const OUTPUT_FORMAT = 'jpg';
const LOGO_PATH_IN_ASSETS = 'images/ONM-logo.png';
const BACKGROUND_IMAGE_PATH_IN_ASSETS = 'images/ONM.png';
const OG_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'template.html');
const EVENT_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'event-template.html');
const YOUTUBE_TEMPLATE_PATH = join(PROJECT_ROOT, 'assets', 'og-template', 'youtube-thumbnail-template.html');
const HOMEPAGE_TITLE = "Advancing Neuromorphic Computing, Together.";
const HOMEPAGE_DESCRIPTION = "Open Neuromorphic (ONM) is a global community fostering education, research, and open-source collaboration in brain-inspired AI and hardware.";
const SIZES = [
  { width: 1200, height: 630, suffix: '16x9' },
  { width: 1200, height: 900, suffix: '4x3' },
  { width: 1080, height: 1080, suffix: '1x1' },
];
const EVENT_SIZE = { width: 1280, height: 1600, suffix: 'portrait' };
const TZ_IANA_MAP = {
  UTC: 'UTC',
  GMT: 'Europe/London',
  BST: 'Europe/London',
  CET: 'Europe/Berlin',
  CEST: 'Europe/Berlin',
  EST: 'America/New_York',
  EDT: 'America/New_York',
  CST: 'America/Chicago',
  CDT: 'America/Chicago',
  MST: 'America/Denver',
  MDT: 'America/Denver',
  PST: 'America/Los_Angeles',
  PDT: 'America/Los_Angeles',
};

async function ensureDir(dirPath) {
  try {
    await mkdir(dirPath, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      throw err;
    }
  }
}

function createHash(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function parseFrontMatter(content) {
  try {
    const clean = content.replace(/^\uFEFF/, '');
    if (clean.startsWith('+++')) {
      return matter(clean, {
        delimiters: '+++',
        language: 'toml',
        engines: { toml: (str) => toml.parse(str) },
      }).data || {};
    }
    return matter(clean).data || {};
  } catch (e) {
    return {};
  }
}

async function getCascadedType(mdFile, indexCache) {
  let cur = dirname(resolve(mdFile));
  const resolvedRoot = resolve(CONTENT_ROOT_DIR);
  while (true) {
    if (!indexCache.has(cur)) {
      const idxPath = join(cur, '_index.md');
      let fm = null;
      if (await pathExists(idxPath)) {
        fm = parseFrontMatter(await readFile(idxPath, 'utf8'));
      }
      indexCache.set(cur, fm);
    }
    const fm = indexCache.get(cur);
    if (fm && fm.cascade) {
      const cascade = fm.cascade;
      if (Array.isArray(cascade)) {
        for (const item of cascade) {
          if (item && typeof item === 'object' && item.type && !('_target' in item)) {
            return String(item.type).trim();
          }
        }
      } else if (typeof cascade === 'object' && cascade.type) {
        return String(cascade.type).trim();
      }
    }
    const parent = dirname(cur);
    if (cur === resolvedRoot || parent === cur) {
      break;
    }
    cur = parent;
  }
  return '';
}

async function getImageDataUri(filePath) {
  try {
    if (!filePath || !(await pathExists(filePath))) {
      return null;
    }
    const buffer = await readFile(filePath);
    return `data:${mimeTypes.lookup(filePath) || 'image/png'};base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.error(`Error reading image file at ${filePath}: ${err.message}`);
    return null;
  }
}

let contributorMap;

async function buildContributorMap() {
  const map = new Map();
  const contributorsDir = join(CONTENT_ROOT_DIR, 'contributors');
  if (await pathExists(contributorsDir)) {
    const mdFiles = await findMarkdownFiles(contributorsDir);
    for (const md of mdFiles) {
      if (basename(md) === '_index.md') {
        continue;
      }
      try {
        const content = await readFile(md, 'utf8');
        const fm = parseFrontMatter(content);
        const slug = basename(dirname(md)).toLowerCase().trim();
        const displayName = fm['title'] ? String(fm['title']).trim() : slug;
        const imagePath = fm['image'] ? join(dirname(md), fm['image']) : null;
        const entry = { name: displayName, imagePath };
        map.set(slug, entry);
        if (fm['title']) {
          map.set(displayName.toLowerCase(), entry);
        }
      } catch (e) {}
    }
  }
  return map;
}

async function resolveContributor(authorRef) {
  if (!authorRef) {
    return { name: '', imagePath: null };
  }
  if (!contributorMap) {
    contributorMap = await buildContributorMap();
  }
  const key = String(authorRef).toLowerCase().trim();
  return contributorMap.get(key) || { name: String(authorRef).trim(), imagePath: null };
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
  if (ianaTz) {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: ianaTz }).format(date);
  }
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
  const startTime = fm['start_time'];
  const endTime = fm['end_time'];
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
  } else {
    const fallbackEnd = fmDate ? toDateValue(fmDate) : new Date();
    if (endTime) {
      const [hours, minutes] = String(endTime).split(':');
      fallbackEnd.setUTCHours(parseInt(hours, 10), parseInt(minutes, 10));
    }
    isUpcoming = !Number.isNaN(fallbackEnd.getTime()) && fallbackEnd.getTime() > Date.now();

    if (isUpcoming) {
      eventDateStr = new Intl.DateTimeFormat('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(toDateValue(fmDate));
      const sTime = startTime || "00:00";
      const eTime = endTime || sTime;
      eventTimeStr = sTime === eTime ? `${sTime} ${tz}`.trim() : `${sTime} - ${eTime} ${tz}`.trim();
    }
  }

  return { isUpcoming, eventDateStr, eventTimeStr };
}

async function processMarkdownFile(mdFile, globalHash, outputData, indexCache) {
  const fileName = basename(mdFile);
  if (fileName !== 'index.md' && fileName !== '_index.md') {
    return;
  }
  const pageDirectory = dirname(mdFile);
  try {
    const fm = parseFrontMatter(await readFile(mdFile, 'utf8'));
    if (fm['draft'] || fm['exclude_sitemap'] || !fm['title'] || !fm['description']) {
      return;
    }

    const pathParts = join(dirname(mdFile), fileName).replace(CONTENT_ROOT_DIR + sep, '').split(sep);

    let contentType = fm['type'] ? String(fm['type']).trim() : '';
    if (!contentType) {
      contentType = await getCascadedType(mdFile, indexCache);
    }
    if (!contentType) {
      if (pathParts.includes('hacking-hours')) {
        contentType = 'hacking-hours';
      } else if (pathParts.includes('student-talks')) {
        contentType = 'student-talks';
      } else if (pathParts.length > 1) {
        contentType = pathParts[0];
      }
    }

    const isSingleEventPage = ['workshops', 'student-talks', 'hacking-hours'].includes(contentType) && fileName === 'index.md';
    let pageOutputs = SIZES.map(s => ({ path: join(pageDirectory, `${basename(pageDirectory)}-og-${s.suffix}.${OUTPUT_FORMAT}`), width: s.width, height: s.height, template: 'default' }));
    let pageData = { title: fm['title'], description: fm['description'], outputs: pageOutputs };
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

      const authors = Array.isArray(fm['author'])
        ? fm['author']
        : (fm['author'] ? [fm['author']] : []);

      for (const authorRef of authors) {
        const resolved = await resolveContributor(authorRef);
        pageData.speakers.push({
          name: resolved.name,
          imageUri: resolved.imagePath ? await getImageDataUri(resolved.imagePath) : null
        });
      }
      if (isUpcoming) {
        pageOutputs.push({ path: join(pageDirectory, `${basename(pageDirectory)}-og-${EVENT_SIZE.suffix}.${OUTPUT_FORMAT}`), width: EVENT_SIZE.width, height: EVENT_SIZE.height, template: 'event' });
      }
      contentToHash += pageData.eventDate + pageData.eventTime + JSON.stringify(pageData.speakers);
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

  const templateBuffer = await readFile(OG_TEMPLATE_PATH);
  const eventTemplateBuffer = await readFile(EVENT_TEMPLATE_PATH);
  const youTubeTemplateBuffer = await readFile(YOUTUBE_TEMPLATE_PATH);
  const logoBuffer = await readFile(join(ASSETS_DIR, LOGO_PATH_IN_ASSETS));
  const backgroundBuffer = await readFile(join(ASSETS_DIR, BACKGROUND_IMAGE_PATH_IN_ASSETS));

  const globalHash = createHash(Buffer.concat([templateBuffer, eventTemplateBuffer, youTubeTemplateBuffer, logoBuffer, backgroundBuffer]));

  const absoluteLogoPath = join(ASSETS_DIR, LOGO_PATH_IN_ASSETS);
  const logoDataUri = await getImageDataUri(absoluteLogoPath);
  if (!logoDataUri) {
    console.error(`Critical: Could not load logo from ${absoluteLogoPath}.`);
    process.exit(1);
  }

  const outputData = {
    globalHash,
    logoDataUri,
    backgroundDataUri: await getImageDataUri(join(ASSETS_DIR, BACKGROUND_IMAGE_PATH_IN_ASSETS)) || '',
    pages: [],
  };

  const homepageOgDir = join(STATIC_DIR, 'images');
  await ensureDir(homepageOgDir);
  outputData.pages.push({
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_DESCRIPTION,
    outputs: SIZES.map(s => ({ path: join(homepageOgDir, `og-image-${s.suffix}.${OUTPUT_FORMAT}`), width: s.width, height: s.height, template: 'default' })),
    finalHash: createHash(createHash(HOMEPAGE_TITLE + HOMEPAGE_DESCRIPTION) + globalHash)
  });

  const markdownFiles = await findMarkdownFiles(CONTENT_ROOT_DIR);
  const indexCache = new Map();
  for (const mdFile of markdownFiles) {
    await processMarkdownFile(mdFile, globalHash, outputData, indexCache);
  }

  await writeFile(OUTPUT_JSON_PATH, JSON.stringify(outputData, null, 2));
  console.log(`Data for ${outputData.pages.length} pages collected.`);
}

collectData().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
