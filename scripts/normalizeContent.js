#!/usr/bin/env node
"use strict";

const fs = require('fs/promises');
const path = require('path');
const {
  findFilesWithExt,
  toPosixRel,
  loadContributors,
  loadEventTypes,
  loadSchema,
} = require('./lib/utils');

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'content');

function splitFrontMatter(text) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  for (const [kind, delim] of [['yaml', '---'], ['toml', '+++']]) {
    const prefix = delim + nl;
    if (!text.startsWith(prefix)) continue;
    const endMarker = nl + delim + nl;
    const idx = text.indexOf(endMarker, prefix.length);
    if (idx !== -1) {
      const fmRaw = text.slice(prefix.length, idx);
      const body = text.slice(idx + endMarker.length);
      return { kind, lines: fmRaw ? fmRaw.split(nl) : [], body, nl, delim, hasBodyNl: true };
    }
    const endEof = nl + delim;
    if (text.endsWith(endEof)) {
      const fmRaw = text.slice(prefix.length, -endEof.length);
      return { kind, lines: fmRaw ? fmRaw.split(nl) : [], body: '', nl, delim, hasBodyNl: false };
    }
  }
  return { kind: null, lines: null, body: text, nl, delim: null, hasBodyNl: true };
}

function splitValueAndComment(raw) {
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inDouble) { escape = true; continue; }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(raw[i - 1]))) {
      return [raw.slice(0, i).trim(), ' ' + raw.slice(i).trimEnd()];
    }
  }
  return [raw.trim(), ''];
}

function unquote(val) {
  const s = val.trim();
  if (s.length >= 2 && ((s[0] === '"' && s[s.length - 1] === '"') || (s[0] === "'" && s[s.length - 1] === "'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function quoteYaml(val) {
  return `"${String(val).replaceAll('"', '\\"')}"`;
}

function resolvePersonToken(val, slugs, titleToSlug) {
  const clean = String(val || '').trim();
  if (!clean || slugs.has(clean)) return clean;
  return titleToSlug.get(clean.toLowerCase()) || clean;
}

function splitInlineItems(inner) {
  const items = [];
  let buf = '';
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  for (const ch of inner) {
    if (escape) { buf += ch; escape = false; continue; }
    if (ch === '\\' && inDouble) { buf += ch; escape = true; continue; }
    if (ch === "'" && !inDouble) { inSingle = !inSingle; buf += ch; }
    else if (ch === '"' && !inSingle) { inDouble = !inDouble; buf += ch; }
    else if (ch === ',' && !inSingle && !inDouble) { items.push(buf.trim()); buf = ''; }
    else buf += ch;
  }
  if (buf) items.push(buf.trim());
  return items;
}

function normalizeInlineList(valPart, slugs, titleToSlug) {
  const inner = valPart.slice(1, -1).trim();
  if (!inner) return [valPart, false];
  const rawItems = splitInlineItems(inner);
  const newItems = [];
  let changed = false;
  for (const item of rawItems) {
    if (!item) continue;
    const uq = unquote(item);
    const resolved = resolvePersonToken(uq, slugs, titleToSlug);
    if (resolved !== uq) {
      changed = true;
      newItems.push(quoteYaml(resolved));
    } else {
      newItems.push(item);
    }
  }
  return [`[${newItems.join(', ')}]`, changed];
}

function normalizeYaml(lines, slugs, titleToSlug, cascadeType, ancestorCascadeType, personKeys) {
  const out = [];
  let changed = false;
  let currentKey = null;
  let inProductionCredits = false;
  let inContributors = false;
  const hasCascade = lines.some((ln) => /^cascade\s*:/.test(ln));

  for (let line of lines) {
    if (!line.trim() || line.trimStart().startsWith('#')) {
      out.push(line);
      continue;
    }

    const mTop = line.match(/^([A-Za-z0-9_-]+)\s*:(.*)$/);
    if (mTop) {
      let [, key, rest] = mTop;
      if (key === 'date-end') {
        key = 'date_end';
        line = `date_end:${rest}`;
        changed = true;
      }

      const [valPart, commentPart] = splitValueAndComment(rest);
      if (ancestorCascadeType && key === 'type' && unquote(valPart) === ancestorCascadeType) {
        changed = true;
        currentKey = null;
        inProductionCredits = false;
        inContributors = false;
        continue;
      }

      if (key === 'layout' && unquote(valPart) === 'community_projects') {
        out.push(`layout: ${quoteYaml('community-projects')}${commentPart}`);
        changed = true;
        currentKey = null;
        inProductionCredits = false;
        inContributors = false;
        continue;
      }

      inProductionCredits = key === 'production_credits';
      inContributors = key === 'contributors';
      currentKey = key;

      if (personKeys.has(key) && valPart) {
        if (valPart.startsWith('[') && valPart.endsWith(']')) {
          const [newList, listChanged] = normalizeInlineList(valPart, slugs, titleToSlug);
          if (listChanged) {
            line = `${key}: ${newList}${commentPart}`;
            changed = true;
          }
          out.push(line);
          currentKey = null;
          continue;
        }
        const uq = unquote(valPart);
        if (uq !== 'null' && uq !== '~' && uq !== '') {
          const resolved = resolvePersonToken(uq, slugs, titleToSlug);
          if (key === 'author') {
            out.push(`author:${commentPart}`);
            out.push(`  - ${quoteYaml(resolved)}`);
            changed = true;
            currentKey = null;
            continue;
          }
          if (resolved !== uq) {
            out.push(`${key}: ${quoteYaml(resolved)}${commentPart}`);
            changed = true;
            currentKey = null;
            continue;
          }
        }
        currentKey = null;
      }

      out.push(line);
      continue;
    }

    if (personKeys.has(currentKey)) {
      const mItem = line.match(/^(\s*-\s+)(.+)$/);
      if (mItem) {
        const [, prefix, itemRest] = mItem;
        const [valPart, commentPart] = splitValueAndComment(itemRest);
        const uq = unquote(valPart);
        const resolved = resolvePersonToken(uq, slugs, titleToSlug);
        if (resolved !== uq) {
          line = `${prefix}${quoteYaml(resolved)}${commentPart}`;
          changed = true;
        }
        out.push(line);
        continue;
      }
    }

    if (inProductionCredits) {
      const mName = line.match(/^(\s*(?:-\s+)?name\s*:\s*)(.+)$/);
      if (mName) {
        const [, prefix, itemRest] = mName;
        const [valPart, commentPart] = splitValueAndComment(itemRest);
        const uq = unquote(valPart);
        const resolved = resolvePersonToken(uq, slugs, titleToSlug);
        if (resolved !== uq) {
          line = `${prefix}${quoteYaml(resolved)}${commentPart}`;
          changed = true;
        }
        out.push(line);
        continue;
      }
    }

    if (inContributors) {
      const mSlug = line.match(/^(\s*(?:-\s+)?(?:slug|name)\s*:\s*)(.+)$/);
      if (mSlug) {
        const [, prefix, itemRest] = mSlug;
        const [valPart, commentPart] = splitValueAndComment(itemRest);
        const uq = unquote(valPart);
        const resolved = resolvePersonToken(uq, slugs, titleToSlug);
        if (resolved !== uq) {
          const newPrefix = prefix.replace(/name\s*:\s*$/, 'slug: ');
          line = `${newPrefix}${quoteYaml(resolved)}${commentPart}`;
          changed = true;
        }
        out.push(line);
        continue;
      }
    }

    out.push(line);
  }

  if (cascadeType && !hasCascade) {
    out.push('cascade:');
    out.push(`  type: ${quoteYaml(cascadeType)}`);
    changed = true;
  }

  return [out, changed];
}

function normalizeToml(lines, cascadeType) {
  if (!cascadeType || lines.some((ln) => /^\[cascade\]/.test(ln.trim()))) {
    return [lines, false];
  }
  const out = [...lines];
  if (out.length > 0 && out[out.length - 1].trim()) out.push('');
  out.push('[cascade]');
  out.push(`type = "${cascadeType}"`);
  return [out, true];
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has('--apply');
  const check = args.has('--check');

  const { slugs, titleToSlug } = await loadContributors(CONTENT);
  const schema = await loadSchema(ROOT);
  const personKeys = new Set((schema.contributor_fields && schema.contributor_fields.person_keys) || ['author', 'maintainer', 'maintainers']);
  const eventTypes = await loadEventTypes(ROOT);
  const sectionCascades = {};
  const cascadePrefixes = [];
  for (const sc of schema.section_cascades || []) {
    sectionCascades[`content/${sc.section}/_index.md`] = sc.type;
    cascadePrefixes.push([`content/${sc.section}/`, `content/${sc.section}/_index.md`, sc.type]);
  }
  for (const et of eventTypes.leafEventTypes) {
    sectionCascades[`content/${et.section}/_index.md`] = et.id;
    cascadePrefixes.push([`content/${et.section}/`, `content/${et.section}/_index.md`, et.id]);
  }
  cascadePrefixes.sort((a, b) => b[0].length - a[0].length);

  const mdFiles = (await findFilesWithExt(CONTENT, ['.md'])).sort();
  const modified = [];

  for (const mdPath of mdFiles) {
    const rel = toPosixRel(ROOT, mdPath);
    const text = await fs.readFile(mdPath, 'utf8');
    const { kind, lines, body, nl, delim, hasBodyNl } = splitFrontMatter(text);
    if (!kind || !lines) continue;

    const cascadeType = sectionCascades[rel] || null;
    const anc = cascadePrefixes.find(([prefix, idxRel]) => rel.startsWith(prefix) && rel !== idxRel);
    const ancestorCascadeType = anc ? anc[2] : null;
    const [newLines, changed] = kind === 'yaml'
      ? normalizeYaml(lines, slugs, titleToSlug, cascadeType, ancestorCascadeType, personKeys)
      : normalizeToml(lines, cascadeType);

    if (changed) {
      modified.push(rel);
      if (apply) {
        const newFm = newLines.join(nl);
        const newText = hasBodyNl
          ? `${delim}${nl}${newFm}${nl}${delim}${nl}${body}`
          : `${delim}${nl}${newFm}${nl}${delim}`;
        await fs.writeFile(mdPath, newText, 'utf8');
      }
    }
  }

  const mode = apply ? 'APPLIED' : 'DRY-RUN';
  console.log(`[${mode}] Files needing normalization: ${modified.length}`);
  for (const p of modified) console.log(`  - ${p}`);
  if (modified.length > 0 && !apply) console.log('Re-run with --apply to write changes.');
  if (check && modified.length > 0 && !apply) process.exit(1);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Error normalizing content:', err);
    process.exit(1);
  });
}

module.exports = {
  splitFrontMatter,
  splitValueAndComment,
  normalizeInlineList,
  normalizeYaml,
  normalizeToml,
};
