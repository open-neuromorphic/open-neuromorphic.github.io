"use strict";

const { extractGithubRepoPath } = require('./utils');

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const TOPIC_LABELS = {
  snn: 'SNN', iot: 'IoT', ai: 'AI', fpga: 'FPGA', vlsi: 'VLSI',
  asic: 'ASIC', nir: 'NIR', nlp: 'NLP', rtl: 'RTL', 'ar-vr': 'AR/VR',
  'algorithms-learning': 'Algorithms & Learning',
};

const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const toSlice = (v) => (Array.isArray(v) ? v : v != null ? [v] : [])
  .map((x) => (typeof x === 'string' ? x.trim() : x))
  .filter((x) => x !== null && x !== undefined && x !== '');
const urlize = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const humanizeTitle = (s) => String(s || '').replace(/[-_]+/g, ' ').trim()
  .replace(/\b\w/g, (c) => c.toUpperCase());
const formatTopic = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return '';
  return TOPIC_LABELS[s.toLowerCase()] || (/[A-Z]/.test(s) ? s : humanizeTitle(s));
};
const formatNum = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.trunc(Number(n) || 0));

function parseDate(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const [year, month, day] = [val.getUTCFullYear(), val.getUTCMonth() + 1, val.getUTCDate()];
    const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { year, month, day, iso, ts: val.getTime() };
  }
  const raw = String(val).trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const ts = Date.parse(raw);
  if (m) {
    const [year, month, day] = [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
    return { year, month, day, iso: `${m[1]}-${m[2]}-${m[3]}`, ts: Number.isNaN(ts) ? Date.UTC(year, month - 1, day) : ts };
  }
  return Number.isNaN(ts) ? null : parseDate(new Date(ts));
}

const fmtMonYr = (p) => (p ? `${MONTHS_SHORT[p.month - 1]} ${p.year}` : '');
const fmtMonDay = (p) => (p ? `${MONTHS_LONG[p.month - 1]} ${p.day}` : '');
const fmtFullShort = (p) => (p ? `${MONTHS_SHORT[p.month - 1]} ${p.day}, ${p.year}` : '');

function formatTenure({ since = '', until = '', active = false, isStewardship = false, minYear = 0, maxYear = 0, years = [] }) {
  const s = parseDate(since);
  const u = parseDate(until);
  if (s && u) {
    if (s.month === 1 && s.day === 1 && u.month === 12 && u.day === 31) {
      return s.year === u.year ? String(s.year) : `${s.year} – ${u.year}`;
    }
    const sf = fmtMonYr(s);
    const uf = fmtMonYr(u);
    return sf === uf ? sf : `${sf} – ${uf}`;
  }
  if (s && (active || !years.length)) {
    return s.month === 1 && s.day === 1 ? `Since ${s.year}` : `Since ${fmtMonYr(s)}`;
  }
  if (active) {
    if (isStewardship) return 'Ongoing';
    if (minYear > 0 && minYear < maxYear) return `${minYear} – Present`;
    return minYear > 0 ? `Since ${minYear}` : '';
  }
  if (years.length) {
    const uniq = Array.from(new Set(years)).sort((a, b) => a - b);
    if (minYear === maxYear) return String(maxYear);
    if (uniq.length === maxYear - minYear + 1) return `${minYear} – ${maxYear}`;
    return uniq.join(', ');
  }
  return '';
}

function normalizeRoleEntry(entry, { defaultRole, defaultYear, nowYear, forceInactive = false, endYear = 0, lastActiveYear = 0, isStewardship = false }) {
  if (!entry || typeof entry !== 'object') return null;
  const ref = String(entry.slug || entry.name || '').trim();
  if (!ref) return null;
  const role = String(entry.role || defaultRole).trim() || defaultRole;
  const isActive = !forceInactive && Boolean(entry.active);
  const s = parseDate(entry.since);
  const u = parseDate(entry.until);
  const sinceYear = s ? s.year : defaultYear;
  let untilYear = u ? u.year : isActive ? nowYear : (endYear || lastActiveYear || sinceYear);
  if (untilYear < sinceYear) untilYear = sinceYear;
  const yearInts = Array.from({ length: untilYear - sinceYear + 1 }, (_, i) => sinceYear + i);
  const years = yearInts.map(String);
  const latestYrStr = String(untilYear);
  const sortDate = u ? u.iso : (isActive && s ? s.iso : `${latestYrStr}-12-31`);
  const sinceStr = s ? s.iso : '';
  const untilStr = u ? u.iso : '';
  const span = formatTenure({
    since: sinceStr, until: untilStr, active: isActive, isStewardship,
    minYear: sinceYear, maxYear: untilYear, years: yearInts,
  });
  return {
    ref, role, since: sinceStr, until: untilStr, since_year: sinceYear, until_year: untilYear,
    years, latest_year: latestYrStr, sort_date: sortDate, span,
    since_label: formatTenure({ since: sinceStr }), is_active: isActive,
  };
}

function parseRepoInfo(sourceCode, fmStars, starsByLower) {
  const repoUrl = String(sourceCode || '').trim();
  let repoPath = '';
  let isGithub = false;
  let isGitlab = false;
  if (repoUrl) {
    const gh = extractGithubRepoPath(repoUrl);
    if (gh) { isGithub = true; repoPath = gh; }
    else {
      try {
        const parsed = new URL(repoUrl);
        const host = parsed.hostname.toLowerCase();
        const p = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');
        if (host === 'github.com' || host === 'www.github.com') { isGithub = true; repoPath = p; }
        else if (host === 'gitlab.com' || host === 'www.gitlab.com') { isGitlab = true; repoPath = p; }
      } catch {}
    }
  }
  let stars = 0;
  let foundLive = false;
  if (isGithub && repoPath && starsByLower.has(repoPath.toLowerCase())) {
    stars = Number(starsByLower.get(repoPath.toLowerCase())) || 0;
    foundLive = true;
  }
  const hasParamsStars = fmStars !== undefined && fmStars !== null && fmStars !== '';
  if (!foundLive && hasParamsStars) stars = Number(fmStars) || 0;
  return {
    repo_path: repoPath, repo_url: repoUrl, is_github: isGithub, is_gitlab: isGitlab,
    stars: Math.trunc(stars), has_stars: foundLive || hasParamsStars,
  };
}

function getInitiativeRawContributors(fm, governance) {
  const src = String(fm.governance_source || '').trim().toLowerCase();
  if (src === 'core_leadership_team') {
    const current = (governance.core_leadership_team || []).map((x) => ({
      slug: x.slug || '', name: x.name || '', role: x.role || 'Core Leadership Team', since: x.since || '', until: '', active: true,
    }));
    const past = (governance.past_leadership_terms || []).flatMap((term) => (term.officers || []).map((o) => ({
      slug: o.slug || '', name: o.name || '', role: o.role || 'Officer',
      since: o.since || term.since || '', until: o.until || term.until || '', active: false,
    })));
    return [...current, ...past];
  }
  if (src === 'founders') {
    return [...(governance.founders || [])]
      .sort((a, b) => (Number(a.member_id) || 0) - (Number(b.member_id) || 0))
      .map((x) => ({ slug: x.slug || '', name: x.name || '', role: x.role || 'Founder', since: x.since || '', until: x.until || '', active: false }));
  }
  return Array.isArray(fm.contributors) ? fm.contributors : [];
}

function computeInitiativeStatus(page, governance, nowYear, nowMs) {
  const fm = page.fm;
  const pageYear = page.date ? page.date.year : nowYear;
  const explicit = String(fm.status || '').trim().toLowerCase();
  const isFoundational = explicit === 'foundational';
  const endDt = parseDate(fm.date_end);
  const lastActiveYear = Number(fm.last_active_year) || 0;
  const isEnded = explicit === 'completed' || isFoundational || Boolean(endDt && explicit !== 'active' && endDt.ts <= nowMs);
  let isPaused = explicit === 'paused' || (!isEnded && lastActiveYear > 0 && lastActiveYear < nowYear);

  const entries = getInitiativeRawContributors(fm, governance)
    .map((e) => normalizeRoleEntry(e, {
      defaultRole: 'Contributor', defaultYear: pageYear, nowYear,
      forceInactive: isEnded || isPaused, endYear: endDt ? endDt.year : 0, lastActiveYear,
    }))
    .filter(Boolean);
  const activeEntries = entries.filter((e) => e.is_active);
  const pastEntries = entries.filter((e) => !e.is_active);
  const latestYear = entries.reduce((m, e) => Math.max(m, e.until_year), 0);
  const hasActiveCohort = activeEntries.length > 0;
  if (!isEnded && !isPaused && entries.length > 0 && !hasActiveCohort) isPaused = true;

  let displayPeople = [];
  let displayLabel = '';
  if (entries.length > 0) {
    const latestPeople = entries.filter((e) => e.until_year === latestYear).map((e) => e.ref);
    if (hasActiveCohort) {
      displayPeople = Array.from(new Set(activeEntries.map((e) => e.ref)));
      displayLabel = displayPeople.length > 1 ? 'Current Contributors' : 'Current Contributor';
    } else if (latestPeople.length > 0) {
      displayPeople = Array.from(new Set(latestPeople));
      const noun = displayPeople.length > 1 ? 'Contributors' : 'Contributor';
      displayLabel = isFoundational ? noun : `${latestYear} ${noun}`;
    } else {
      displayPeople = Array.from(new Set(entries.map((e) => e.ref)));
      displayLabel = displayPeople.length > 1 ? 'Contributors' : 'Contributor';
    }
  }

  let badge = 'Active';
  let badgeClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300';
  const startY = page.date ? page.date.year : 0;
  if (isFoundational) {
    badge = startY > 0 ? `Foundational · ${startY}` : 'Foundational';
    badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200';
  } else if (isEnded) {
    const endY = endDt ? endDt.year : startY;
    badge = startY > 0 ? (endY > startY ? `Past · ${startY}–${endY}` : `Past · ${startY}`) : 'Past';
    badgeClass = 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
  } else if (isPaused) {
    const py = lastActiveYear > 0 ? lastActiveYear : latestYear;
    badge = py > 0 ? `Last Active · ${py}` : 'Paused';
    badgeClass = 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
  }

  return {
    state: isFoundational ? 'foundational' : isEnded ? 'ended' : isPaused ? 'paused' : 'active',
    is_active: !isEnded && !isPaused, is_paused: isPaused, is_ended: isEnded, is_foundational: isFoundational,
    badge, badge_class: badgeClass, display_people: displayPeople, display_label: displayLabel,
    latest_year: latestYear, has_active_cohort: hasActiveCohort, has_contributors: entries.length > 0,
    entries, active_entries: activeEntries, past_entries: pastEntries,
  };
}

function classifyDeliverable(page, eventMetaById, leafEventIds) {
  const evMeta = eventMetaById.get(page.type) || eventMetaById.get(page.section) || null;
  if (evMeta && leafEventIds.has(evMeta.id)) {
    const plural = evMeta.label || '';
    const singular = evMeta.singular_label || plural;
    return { kind: 'event', singular, plural, fallback: singular || humanizeTitle(page.type) };
  }
  const t = page.type.toLowerCase();
  if (page.section === 'blog') return { kind: 'blog', singular: 'Blog Post', plural: 'Blog Posts', fallback: 'Blog Post' };
  if (t === 'community-resources') return { kind: 'resource', singular: 'Community Resource', plural: 'Community Resources', fallback: 'Community Resource' };
  if (t === 'research-papers') return { kind: 'paper', singular: 'Approved Research', plural: 'Research Papers', fallback: 'Approved Research' };
  return null;
}

function buildHighlights(fm, timeline, activeCount, swCount, authoredDeliverables, pageByPath, softwareByPath, eventMetaById, leafEventIds) {
  const highlights = [];
  const seen = new Set();
  for (const raw of toSlice(fm.featured_items)) {
    if (highlights.length >= 4) break;
    const p = pageByPath.get(String(raw).replace(/^\/+|\/+$/g, ''));
    if (!p || seen.has(p.path)) continue;
    seen.add(p.path);
    let badge = 'Featured';
    let tone = 'primary';
    let subtitle = '';
    const ev = eventMetaById.get(p.type) || eventMetaById.get(p.section);
    if (ev && leafEventIds.has(ev.id) && !p.isSection) {
      badge = ev.label; subtitle = fmtFullShort(p.date);
    } else if (p.type.toLowerCase() === 'neuromorphic-software') {
      badge = 'Software';
      const sw = softwareByPath.get(p.path);
      const parts = [];
      if (sw && (sw.has_stars || sw.stars > 0)) parts.push(`${formatNum(sw.stars)} stars`);
      if (p.fm.language) parts.push(String(p.fm.language));
      subtitle = parts.join(' · ');
    } else if (p.type.toLowerCase() === 'initiatives') {
      badge = 'Initiative'; tone = 'emerald';
    } else if (p.type.toLowerCase() === 'research-papers') {
      badge = 'Approved Research'; tone = 'emerald'; subtitle = fmtFullShort(p.date);
    } else if (p.section === 'blog') {
      badge = 'Blog Post'; tone = 'amber'; subtitle = fmtFullShort(p.date);
    }
    highlights.push({ title: p.title, description: p.description, path: p.path, badge, subtitle, tone });
  }
  const breadth = activeCount + swCount + timeline.length;
  if (highlights.length === 0 && breadth >= 4 && authoredDeliverables >= 2) {
    for (const item of timeline) {
      if (highlights.length >= 3) break;
      if (item.is_historical_initiative || item.is_credit || item.role !== 'Author' || seen.has(item.path)) continue;
      seen.add(item.path);
      const tone = item.badge_label === 'Blog Post' ? 'amber' : (item.badge_label === 'Approved Research' ? 'emerald' : 'primary');
      const target = pageByPath.get(item.path);
      highlights.push({
        title: item.title, description: target ? target.description : '', path: item.path,
        badge: item.badge_label, subtitle: item.full_date_label, tone,
      });
    }
  }
  return highlights;
}

module.exports = {
  cmpStr, toSlice, urlize, formatTopic, parseDate, fmtMonDay, fmtFullShort,
  normalizeRoleEntry, parseRepoInfo, computeInitiativeStatus, classifyDeliverable, buildHighlights,
};
