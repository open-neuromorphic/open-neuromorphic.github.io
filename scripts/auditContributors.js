#!/usr/bin/env node
"use strict";

const fs = require('fs/promises');
const path = require('path');
const { pathExists, findFilesWithExt, parseFrontMatter, toPosixRel } = require('./lib/utils');
const { loadTomlPeopleRefs } = require('./lib/validators/configAndData');
const { parseIconSpec, loadDeclaredIcons } = require('./lib/validators/assetsAndTemplates');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');
const CONTRIBUTORS_DIR = path.join(CONTENT, 'contributors');
const PLACEHOLDER_RE = /#\s*(?:Placeholder|To be replaced|Photo needed|No image|assumed from name)/i;

function parseArgs(argv) {
  let staleDays = 365;
  let json = false;
  let strict = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') json = true;
    else if (arg === '--strict') strict = true;
    else if (arg === '--stale-days' && argv[i + 1]) staleDays = parseInt(argv[++i], 10) || 365;
    else if (arg.startsWith('--stale-days=')) staleDays = parseInt(arg.slice('--stale-days='.length), 10) || 365;
  }
  return { staleDays, json, strict };
}

function extractRawFrontMatter(text) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  for (const delim of ['---', '+++']) {
    const prefix = delim + nl;
    if (!text.startsWith(prefix)) continue;
    const endMarker = nl + delim + nl;
    const idx = text.indexOf(endMarker, prefix.length);
    if (idx !== -1) return text.slice(prefix.length, idx);
    const eofMarker = nl + delim;
    if (text.endsWith(eofMarker)) return text.slice(prefix.length, -eofMarker.length);
  }
  return '';
}

function parseIsoDate(val) {
  if (!val) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return val.toISOString().slice(0, 10);
  }
  const str = String(val).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const dt = new Date(`${str}T00:00:00Z`);
  return Number.isNaN(dt.getTime()) ? null : str;
}

function daysBetween(isoA, isoB) {
  const a = new Date(`${isoA}T00:00:00Z`).getTime();
  const b = new Date(`${isoB}T00:00:00Z`).getTime();
  return Math.floor((a - b) / 86400000);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const todayIso = new Date().toISOString().slice(0, 10);
  const { declared: registeredIcons } = await loadDeclaredIcons(ROOT);

  const profiles = new Map();
  const titleToSlug = new Map();

  if (await pathExists(CONTRIBUTORS_DIR)) {
    const entries = (await fs.readdir(CONTRIBUTORS_DIR, { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const dirPath = path.join(CONTRIBUTORS_DIR, entry.name);
      const idxPath = path.join(dirPath, 'index.md');
      if (!(await pathExists(idxPath))) continue;
      const rawText = await fs.readFile(idxPath, 'utf8');
      let fm = {};
      try { fm = parseFrontMatter(rawText); } catch {}
      const slug = entry.name;
      const title = String(fm.title || slug).trim();
      profiles.set(slug, {
        path: toPosixRel(ROOT, idxPath),
        slug,
        title,
        fm,
        fmRaw: extractRawFrontMatter(rawText),
        dir: dirPath,
      });
      titleToSlug.set(title.toLowerCase(), slug);
    }
  }

  const activityDates = new Map(Array.from(profiles.keys(), (s) => [s, []]));
  const activityCounts = new Map(Array.from(profiles.keys(), (s) => [s, 0]));
  const unprofiled = new Map();

  const recordRef = (rawRef, pageDate) => {
    const key = String(rawRef || '').trim();
    if (!key) return;
    const slug = profiles.has(key) ? key : titleToSlug.get(key.toLowerCase());
    if (slug) {
      activityCounts.set(slug, (activityCounts.get(slug) || 0) + 1);
      if (pageDate) activityDates.get(slug).push(pageDate);
    } else {
      unprofiled.set(key, (unprofiled.get(key) || 0) + 1);
    }
  };

  const mdFiles = (await findFilesWithExt(CONTENT, ['.md'])).sort();
  for (const mdPath of mdFiles) {
    if (path.dirname(path.dirname(mdPath)) === CONTRIBUTORS_DIR) continue;
    let fm = {};
    try { fm = parseFrontMatter(await fs.readFile(mdPath, 'utf8')); } catch { continue; }
    if (!fm || Object.keys(fm).length === 0 || fm.draft === true) continue;
    const pdate = parseIsoDate(fm.date);
    for (const field of ['author', 'maintainer', 'maintainers']) {
      const val = fm[field];
      if (!val) continue;
      for (const item of Array.isArray(val) ? val : [val]) {
        if (typeof item === 'string') recordRef(item, pdate);
      }
    }
    if (Array.isArray(fm.production_credits)) {
      for (const cred of fm.production_credits) {
        if (cred && typeof cred === 'object' && cred.name) recordRef(cred.name, pdate);
      }
    }
    if (Array.isArray(fm.contributors)) {
      for (const contrib of fm.contributors) {
        if (contrib && typeof contrib === 'object') {
          const ref = contrib.slug || contrib.name;
          if (ref) recordRef(ref, pdate);
        }
      }
    }
  }

  for (const ref of await loadTomlPeopleRefs(ROOT)) recordRef(ref, null);

  const issues = [];
  const stats = {
    total_profiles: profiles.size,
    missing_role_or_affiliation: 0,
    missing_bio_summary: 0,
    missing_expertise: 0,
    stale_or_missing_lastmod: 0,
    missing_image_on_disk: 0,
    empty_image: 0,
    placeholder_comments: 0,
    unregistered_social_icons: 0,
  };
  let strictFailures = 0;

  for (const [slug, info] of profiles.entries()) {
    const fm = info.fm || {};
    if (fm.draft === true) continue;
    const pIssues = [];
    if (!fm.role || !fm.affiliation) {
      stats.missing_role_or_affiliation += 1;
      pIssues.push('missing role/affiliation');
    }
    if (!fm.bio_summary) {
      stats.missing_bio_summary += 1;
      pIssues.push('missing bio_summary');
    }
    if (!Array.isArray(fm.expertise) || fm.expertise.length === 0) {
      stats.missing_expertise += 1;
      pIssues.push('missing expertise');
    }

    const lastmod = parseIsoDate(fm.lastmod);
    const dates = activityDates.get(slug) || [];
    const latestAct = dates.length > 0 ? dates.reduce((a, b) => (a > b ? a : b)) : null;
    if (!lastmod) {
      stats.stale_or_missing_lastmod += 1;
      pIssues.push('missing lastmod');
    } else if (daysBetween(todayIso, lastmod) > args.staleDays || (latestAct && latestAct > lastmod)) {
      stats.stale_or_missing_lastmod += 1;
      pIssues.push(`stale lastmod (${lastmod}, latest_activity=${latestAct})`);
    }

    const img = String(fm.image || '').trim();
    if (!img) {
      stats.empty_image += 1;
      pIssues.push('empty image');
    } else if (!/^https?:\/\//i.test(img) && !(await pathExists(path.join(info.dir, img)))) {
      stats.missing_image_on_disk += 1;
      strictFailures += 1;
      pIssues.push(`missing image file: ${img}`);
    }

    if (PLACEHOLDER_RE.test(info.fmRaw)) {
      stats.placeholder_comments += 1;
      strictFailures += 1;
      pIssues.push('contains placeholder YAML comment');
    }

    const seenLinks = new Set();
    for (const soc of Array.isArray(fm.social) ? fm.social : []) {
      if (!soc || typeof soc !== 'object') continue;
      const link = String(soc.link || '').trim();
      if (link) {
        if (seenLinks.has(link)) pIssues.push(`duplicate social URL: ${link}`);
        seenLinks.add(link);
      }
      if (soc.icon && registeredIcons.size > 0) {
        const { style, name } = parseIconSpec(soc.icon);
        if (name && !registeredIcons.has(`${style}:${name}`)) {
          stats.unregistered_social_icons += 1;
          strictFailures += 1;
          pIssues.push(`unregistered social icon: ${style}:${name}`);
        }
      }
    }

    if (pIssues.length > 0) {
      issues.push({
        slug,
        path: info.path,
        activity_count: activityCounts.get(slug) || 0,
        latest_activity: latestAct,
        issues: pIssues,
      });
    }
  }

  const topUnprofiled = Array.from(unprofiled.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].toLowerCase().localeCompare(b[0].toLowerCase())
  );
  const report = {
    stats,
    profiles_needing_attention: issues,
    unprofiled_contributors: topUnprofiled.map(([name, count]) => ({ name, count })),
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Contributor Audit (${stats.total_profiles} profiles)`);
    for (const [k, v] of Object.entries(stats)) {
      if (k !== 'total_profiles') console.log(`  - ${k}: ${v}`);
    }
    console.log(`\nProfiles needing review (${issues.length}):`);
    for (const row of issues.slice(0, 25)) {
      console.log(`  - ${row.slug} (${row.activity_count} refs): ${row.issues.join(', ')}`);
    }
    if (issues.length > 25) {
      console.log(`  ... and ${issues.length - 25} more (pass --json for full output)`);
    }
    if (topUnprofiled.length > 0) {
      console.log(`\nUnprofiled references (${topUnprofiled.length}):`);
      for (const [name, cnt] of topUnprofiled.slice(0, 15)) {
        console.log(`  - ${name}: ${cnt} ref(s)`);
      }
    }
  }

  if (args.strict && strictFailures > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Error auditing contributors:', err);
  process.exit(1);
});
