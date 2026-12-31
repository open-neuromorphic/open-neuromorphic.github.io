"use strict";

const dns = require('node:dns');
const fs = require('fs/promises');
const path = require('path');

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const ROOT = process.cwd();
const DEFAULT_CHANNEL_ID = 'UCMngddCerS2ZOGO5pmaaIUA';
const OUTPUT_PATH = path.join(ROOT, 'data', 'research_shorts.json');
const MAX_SHORTS = 6;
const FETCH_MAX_ATTEMPTS = 3;
const FETCH_RETRY_DELAY_MS = 1500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status) {
  return status === 429 || status >= 500;
}

async function fetchFeedWithRetry(feedUrl, { fetchImpl = fetch, maxAttempts = FETCH_MAX_ATTEMPTS, retryDelayMs = FETCH_RETRY_DELAY_MS } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetchImpl(feedUrl, {
        signal: AbortSignal.timeout(10000),
        headers: {
          'User-Agent': 'open-neuromorphic-site-build',
          Accept: 'application/atom+xml, application/xml, text/xml',
        },
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} ${res.statusText}`);
        err.retryable = isRetryableStatus(res.status);
        throw err;
      }
      return await res.text();
    } catch (err) {
      lastError = err;
      const canRetry = err.retryable !== false && attempt < maxAttempts;
      if (!canRetry) break;
      console.warn(`YouTube Shorts RSS attempt ${attempt}/${maxAttempts} failed (${err.message}); retrying in ${retryDelayMs * attempt}ms...`);
      await sleep(retryDelayMs * attempt);
    }
  }
  throw lastError;
}

function decodeXmlEntities(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'");
}

function extractTagValue(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1].trim()) : '';
}

function extractAttrValue(block, tagName, attrName) {
  const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedAttr = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagMatch = block.match(new RegExp(`<${escapedTag}\\s+([^>]+?)/?>`, 'i'));
  if (!tagMatch) return '';
  const attrMatch = tagMatch[1].match(new RegExp(`${escapedAttr}\\s*=\\s*["']([^"']+)["']`, 'i'));
  return attrMatch ? decodeXmlEntities(attrMatch[1].trim()) : '';
}

function deriveShortTag(title) {
  const lower = String(title || '').toLowerCase();
  if (lower.includes('issue') || lower.includes('mission board')) return 'Mission Board';
  if (lower.includes('research') || lower.includes('paper')) return 'Research Pulse';
  return 'ONM Shorts';
}

function cleanShortTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/\s*\|\s*(?:ONM|Open\s+Neuromorphic)\s*#?Shorts?\s*$/i, '')
    .trim();
}

function parseShortsFeedXml(xmlText, limit = MAX_SHORTS) {
  const entries = String(xmlText || '').match(/<entry>[\s\S]*?<\/entry>/gi) || [];
  const items = [];

  for (const entry of entries) {
    if (items.length >= limit) break;
    const videoId = extractTagValue(entry, 'yt:videoId');
    const rawTitle = extractTagValue(entry, 'title');
    if (!videoId || !rawTitle) continue;

    const altLink = extractAttrValue(entry, 'link', 'href');
    const youtubeUrl = altLink || `https://www.youtube.com/shorts/${videoId}`;
    const thumbnailUrl = extractAttrValue(entry, 'media:thumbnail', 'url')
      || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const portraitThumbnailUrl = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
    const published = extractTagValue(entry, 'published');
    const date = published ? published.slice(0, 10) : '';

    items.push({
      video_id: videoId,
      title: cleanShortTitle(rawTitle),
      raw_title: rawTitle,
      youtube_url: youtubeUrl,
      thumbnail_url: thumbnailUrl,
      portrait_thumbnail_url: portraitThumbnailUrl,
      date,
      tag: deriveShortTag(rawTitle),
    });
  }

  return items;
}

async function resolvePortraitThumbnail(item) {
  // maxresdefault.jpg reflects the selected YouTube thumbnail (centered 9:16 frame
  // in 1280x720, cropped cleanly by object-cover in the 9:16 card); frame0.jpg is
  // the portrait first-frame fallback; oar* URLs are auto-picked mid-video frames.
  const candidates = [
    `https://i.ytimg.com/vi/${item.video_id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${item.video_id}/frame0.jpg`,
  ];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, {
        method: 'HEAD',
        signal: AbortSignal.timeout(4000),
        headers: { 'User-Agent': 'open-neuromorphic-site-build' },
      });
      if (res.ok) return { ...item, portrait_thumbnail_url: candidate };
    } catch {
      // Try next candidate before falling back to RSS thumbnail.
    }
  }
  return { ...item, portrait_thumbnail_url: item.thumbnail_url };
}

async function fetchResearchShorts() {
  const channelId = (process.env.ONM_YOUTUBE_CHANNEL_ID || DEFAULT_CHANNEL_ID).trim();
  if (!channelId.startsWith('UC') || channelId.length < 4) {
    console.warn(`Warning: invalid YouTube channel ID ${JSON.stringify(channelId)}; skipping Shorts fetch.`);
    return;
  }

  const playlistId = `UUSH${channelId.slice(2)}`;
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`;

  try {
    const xml = await fetchFeedWithRetry(feedUrl);
    const parsedItems = parseShortsFeedXml(xml, MAX_SHORTS);
    const items = await Promise.all(parsedItems.map(resolvePortraitThumbnail));
    const payload = {
      channel_id: channelId,
      playlist_id: playlistId,
      updated_at: new Date().toISOString(),
      items,
    };

    await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
    await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`Saved ${items.length} YouTube Research Shorts to ${OUTPUT_PATH}`);
  } catch (err) {
    console.warn(`Warning: failed fetching YouTube Shorts RSS (${err.message}); keeping existing cache if present.`);
  }
}

if (require.main === module) {
  fetchResearchShorts().catch((err) => {
    console.warn(`Warning: unexpected YouTube Shorts fetch error (${err.message}); continuing build.`);
  });
}

module.exports = {
  parseShortsFeedXml,
  deriveShortTag,
  cleanShortTitle,
  isRetryableStatus,
  fetchFeedWithRetry,
};
