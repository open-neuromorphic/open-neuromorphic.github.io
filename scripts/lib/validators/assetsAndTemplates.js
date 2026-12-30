"use strict";

const fs = require('fs/promises');
const path = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');
const { pathExists, findFilesWithExt, toPosixRel } = require('../utils');
const { extractTomlLinksFromObject } = require('./configAndData');

async function readCached(filePath, fileCache) {
  if (fileCache && fileCache.has(filePath)) return fileCache.get(filePath);
  const content = await fs.readFile(filePath, 'utf8');
  if (fileCache) fileCache.set(filePath, content);
  return content;
}

const FA_MODIFIERS = new Set([
  'fa', 'fa-fw', 'fa-lg', 'fa-sm', 'fa-xs', 'fa-2xs', 'fa-xl', 'fa-2xl',
  'fa-spin', 'fa-pulse', 'fa-beat', 'fa-bounce', 'fa-fade', 'fa-shake',
  'fa-inverse', 'fa-border', 'fa-pull-left', 'fa-pull-right',
]);

function parseIconSpec(classString) {
  const parts = String(classString || '').trim().split(/\s+/).filter(Boolean);
  let style = 'solid';
  let faName = '';
  let fallbackName = '';

  for (const part of parts) {
    if (part === 'fas' || part === 'fa-solid' || part === 'solid') {
      style = 'solid';
    } else if (part === 'far' || part === 'fa-regular' || part === 'regular') {
      style = 'regular';
    } else if (part === 'fab' || part === 'fa-brands' || part === 'brands') {
      style = 'brands';
    } else if (FA_MODIFIERS.has(part) || /^fa-([1-9]0?x|rotate-|flip-)/.test(part)) {
      continue;
    } else if (!faName && part.startsWith('fa-')) {
      faName = part.slice(3);
    } else if (!fallbackName) {
      fallbackName = part;
    }
  }
  return { style, name: faName || fallbackName };
}

async function loadDeclaredIcons(root) {
  const errors = [];
  const declared = new Set();
  const usedIconsPath = path.join(root, 'data/used_icons.yml');
  if (!(await pathExists(usedIconsPath))) {
    return { errors: [['data/used_icons.yml', 'missing file']], declared };
  }
  const rawYml = await fs.readFile(usedIconsPath, 'utf8');
  const parsedYml = matter(`---\n${rawYml}\n---`).data || {};
  const svgs = Array.isArray(parsedYml.fontawesome_svgs) ? parsedYml.fontawesome_svgs : [];
  const svgBase = path.join(root, 'node_modules/@fortawesome/fontawesome-free/svgs');
  const hasSvgAssets = await pathExists(svgBase);

  for (const item of svgs) {
    if (!item || !item.style || !item.name) {
      errors.push(['data/used_icons.yml', `invalid icon entry: ${JSON.stringify(item)}`]);
      continue;
    }
    const key = `${item.style}:${item.name}`;
    declared.add(key);
    if (hasSvgAssets) {
      const svgFile = path.join(svgBase, String(item.style), `${item.name}.svg`);
      if (!(await pathExists(svgFile))) {
        errors.push(['data/used_icons.yml', `SVG missing on disk for ${key}`]);
      }
    }
  }
  return { errors, declared };
}

async function auditIcons(root, layoutFiles, fileCache = null) {
  const { errors, declared } = await loadDeclaredIcons(root);
  if (declared.size === 0 && errors.length > 0) return { errors, declared };

  const checkIconString = (src, rawIcon) => {
    const { style, name } = parseIconSpec(rawIcon);
    if (name && !declared.has(`${style}:${name}`)) {
      errors.push([src, `icon ${JSON.stringify(rawIcon)} (${style}:${name}) is not registered in data/used_icons.yml`]);
    }
  };

  for (const relToml of ['config/_default/menus.en.toml', 'data/homepage.toml', 'data/stack_layers.toml']) {
    const filePath = path.join(root, relToml);
    if (!(await pathExists(filePath))) continue;
    const parsed = toml.parse(await fs.readFile(filePath, 'utf8'));
    const icons = [];
    extractTomlLinksFromObject(parsed, new Set(['icon']), icons);
    for (const ic of icons) checkIconString(relToml, ic);
  }

  const eventTypesPath = path.join(root, 'data/event-types.toml');
  if (await pathExists(eventTypesPath)) {
    const parsed = toml.parse(await fs.readFile(eventTypesPath, 'utf8'));
    for (const et of parsed.event_types || []) {
      if (et && et.icon_name) {
        const style = et.icon_style || 'solid';
        if (!declared.has(`${style}:${et.icon_name}`)) {
          errors.push(['data/event-types.toml', `icon ${style}:${et.icon_name} is not registered in data/used_icons.yml`]);
        }
      }
    }
  }

  const socialPath = path.join(root, 'data/social.json');
  if (await pathExists(socialPath)) {
    const social = JSON.parse(await fs.readFile(socialPath, 'utf8'));
    for (const entry of social.main || []) {
      if (entry && entry.icon) checkIconString('data/social.json', entry.icon);
    }
  }

  const iconCallRe = /partial\s+"icon\.html"\s+\(dict\b/g;
  const dictRe = /\(dict\b/g;
  const indirectPairs = [
    [/"style"\s+"(solid|regular|brands)"/, /"icon"\s+"([a-z0-9-]+)"/],
    [/"icon_style"\s+"(solid|regular|brands)"/, /"icon_name"\s+"([a-z0-9-]+)"/],
  ];

  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    const raw = await readCached(filePath, fileCache);
    for (const match of findBalancedDictCalls(raw, iconCallRe)) {
      const args = match.args;
      const nameMatch = args.match(/"name"\s+"([^"]+)"/);
      if (!nameMatch) continue;
      const styleMatch = args.match(/"style"\s+"([^"]+)"/);
      if (/"style"\s+/.test(args) && !styleMatch) continue;
      const style = styleMatch ? styleMatch[1] : 'solid';
      const name = nameMatch[1];
      if (!declared.has(`${style}:${name}`)) {
        errors.push([rel, `literal icon ${style}:${name} is not registered in data/used_icons.yml`]);
      }
    }
    for (const match of findBalancedDictCalls(raw, dictRe)) {
      const args = match.args;
      for (const [styleRe, nameRe] of indirectPairs) {
        const sm = args.match(styleRe);
        const nm = args.match(nameRe);
        if (sm && nm && !declared.has(`${sm[1]}:${nm[1]}`)) {
          errors.push([rel, `indirect icon ${sm[1]}:${nm[1]} is not registered in data/used_icons.yml`]);
        }
      }
    }
  }

  return { errors, declared };
}

async function auditLayouts(root, partialsDir, layoutFiles, fileCache = null) {
  const errors = [];
  const partialRe = /\b(?:partial|partialCached)\s+"([^"]+)"/g;

  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    const raw = await readCached(filePath, fileCache);

    if (/\{\{\/\*\s*---|\/\/\s*---/.test(raw)) {
      errors.push([rel, 'decorative comment found (forbidden by CI)']);
    }
    if (/\brelLangURL\b/.test(raw)) {
      errors.push([rel, 'relLangURL found (use site.GetPage or helpers/resolve-link.html)']);
    }
    if (/(?:^|[^A-Za-z0-9_])(?:site|\.Site)\.Data\b/.test(raw)) {
      errors.push([rel, 'deprecated site.Data / .Site.Data found (use hugo.Data)']);
    }
    if (/\b(?:css\.Sass|resources\.ToCSS|toCSS)\b/.test(raw)) {
      errors.push([rel, 'Sass pipeline retired; use pure CSS in assets/css/ via css.PostCSS']);
    }
    const stripped = raw.replace(/\{\{-?\s*\/\*[\s\S]*?\*\/\s*-?\}\}/g, '');
    if (rel.startsWith('layouts/_partials/')) {
      if (!raw.includes('INPUT CONTRACT')) {
        errors.push([rel, 'partial is missing INPUT CONTRACT header']);
      }
      const returns = stripped.match(/\{\{-?\s*return\b/g) || [];
      if (returns.length > 1) {
        errors.push([rel, `partial has ${returns.length} return statements (Hugo allows at most 1)`]);
      }
    }

    let match;
    while ((match = partialRe.exec(stripped)) !== null) {
      const target = match[1];
      const exactPath = path.join(partialsDir, target);
      const htmlPath = path.join(partialsDir, `${target}.html`);
      if (!(await pathExists(exactPath)) && !(await pathExists(htmlPath))) {
        errors.push([rel, `missing partial target ${JSON.stringify(target)}`]);
      }
    }
  }
  return errors;
}

function findBalancedDictCalls(raw, startRe) {
  const hits = [];
  const re = new RegExp(startRe.source, startRe.flags.includes('g') ? startRe.flags : `${startRe.flags}g`);
  let m;
  while ((m = re.exec(raw)) !== null) {
    let depth = 1, quote = null, i = re.lastIndex;
    while (i < raw.length && depth > 0) {
      const ch = raw[i];
      if (quote) { if (ch === '\\' && i + 1 < raw.length) i += 1; else if (ch === quote) quote = null; }
      else if (ch === '"' || ch === '`') quote = ch;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      i += 1;
    }
    if (depth === 0) hits.push({ match: m, args: raw.slice(re.lastIndex, i - 1) });
  }
  return hits;
}

function parseDictCallKeys(args) {
  const tokens = [];
  let buf = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < args.length; i++) {
    const ch = args[i];
    if (quote) {
      buf += ch;
      if (ch === '\\' && i + 1 < args.length) buf += args[++i];
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === '`') {
      quote = ch;
      buf += ch;
    } else if (ch === '(') {
      depth += 1;
      buf += ch;
    } else if (ch === ')') {
      depth -= 1;
      buf += ch;
    } else if (/\s/.test(ch) && depth === 0) {
      if (buf) { tokens.push(buf); buf = ''; }
    } else {
      buf += ch;
    }
  }
  if (buf) tokens.push(buf);
  const keys = [];
  for (let i = 0; i < tokens.length; i += 2) {
    if (tokens[i].startsWith('"') && tokens[i].endsWith('"')) keys.push(tokens[i].slice(1, -1));
  }
  return keys;
}

async function auditPartialContracts(root, partialsDir, layoutFiles, fileCache = null) {
  const errors = [];
  const contracts = new Map();
  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    if (!rel.startsWith('layouts/_partials/')) continue;
    const raw = await readCached(filePath, fileCache);
    const hdrMatch = raw.match(/\{\{-?\s*\/\*([\s\S]*?)\*\/\s*-?\}\}/);
    if (!hdrMatch) continue;
    const keys = new Map();
    let isDot = false;
    for (const ln of hdrMatch[1].split(/\r?\n/)) {
      const m = ln.trim().match(/^(\.|[a-zA-Z0-9_]+)\s+\([^)]+\)\s*(required|optional)?/);
      if (!m) continue;
      if (m[1] === '.') isDot = true;
      else keys.set(m[1], m[2] || 'optional');
    }
    if (!isDot && keys.size > 0) contracts.set(toPosixRel(partialsDir, filePath), keys);
  }

  const callRe = /partial(?:Cached)?\s+"([^"]+)"\s+\(dict\b/g;
  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    const raw = await readCached(filePath, fileCache);
    for (const hit of findBalancedDictCalls(raw, callRe)) {
      const target = hit.match[1].endsWith('.html') ? hit.match[1] : `${hit.match[1]}.html`;
      const spec = contracts.get(target);
      if (!spec) continue;
      const passed = new Set(parseDictCallKeys(hit.args));
      for (const k of passed) {
        if (!spec.has(k)) errors.push([rel, `partial "${target}" called with undocumented key ${JSON.stringify(k)}`]);
      }
      for (const [k, req] of spec.entries()) {
        if (req === 'required' && !passed.has(k)) {
          errors.push([rel, `partial "${target}" missing required key ${JSON.stringify(k)}`]);
        }
      }
    }
  }
  return errors;
}

async function auditDomBindings(root, layoutFiles, assetsJsDir, fileCache = null) {
  const errors = [];
  const jsFiles = await findFilesWithExt(assetsJsDir, ['.js']);
  if (jsFiles.length === 0 || layoutFiles.length === 0) return errors;
  const layoutBlob = (await Promise.all(layoutFiles.map((f) => readCached(f, fileCache)))).join('\n');
  const jsEntries = await Promise.all(jsFiles.map(async (f) => [toPosixRel(root, f), await readCached(f, fileCache)]));

  const jsCreatedIds = new Set();
  const jsCreatedClasses = new Set();
  for (const [, raw] of jsEntries) {
    for (const m of raw.matchAll(/\.id\s*=\s*['"]([^'"]+)['"]/g)) jsCreatedIds.add(m[1]);
    for (const m of raw.matchAll(/className\s*=\s*['"]([^'"]+)['"]/g)) {
      for (const c of m[1].split(/\s+/).filter(Boolean)) jsCreatedClasses.add(c);
    }
    for (const m of raw.matchAll(/classList\.(?:add|toggle)\(([^)]+)\)/g)) {
      for (const cm of m[1].matchAll(/['"]([a-zA-Z0-9_-]+)['"]/g)) jsCreatedClasses.add(cm[1]);
    }
  }

  for (const [rel, raw] of jsEntries) {
    const ids = new Set();
    const dataAttrs = new Set();
    const classes = new Set();
    for (const m of raw.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)) ids.add(m[1]);
    for (const m of raw.matchAll(/(?:querySelector(?:All)?|closest)\(\s*(['"])([^\n]*?)\1\s*\)/g)) {
      const sel = m[2];
      for (const im of sel.matchAll(/#([a-zA-Z_][a-zA-Z0-9_-]*)/g)) ids.add(im[1]);
      for (const dm of sel.matchAll(/\[(data-[a-z0-9-]+)/g)) dataAttrs.add(dm[1]);
      for (const cm of sel.matchAll(/\.([a-zA-Z_][a-zA-Z0-9_-]*)/g)) classes.add(cm[1]);
    }
    for (const id of ids) {
      const ok = layoutBlob.includes(`id="${id}"`) || layoutBlob.includes(`id='${id}'`)
        || (id === 'TableOfContents' && layoutBlob.includes('.TableOfContents'))
        || jsCreatedIds.has(id);
      if (!ok) errors.push([rel, `DOM selector #${id} not found in layouts/ or JS creation`]);
    }
    for (const da of dataAttrs) {
      if (!layoutBlob.includes(da)) errors.push([rel, `DOM selector [${da}] not found in layouts/`]);
    }
    for (const cls of classes) {
      const re = new RegExp(`(?<![a-zA-Z0-9_-])${cls.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(?![a-zA-Z0-9_-])`);
      if (!re.test(layoutBlob) && !jsCreatedClasses.has(cls)) {
        errors.push([rel, `DOM selector .${cls} not found in layouts/ or JS creation`]);
      }
    }
  }
  return errors;
}

async function auditAssets(root, assetsJsDir, assetsCssDir, fileCache = null) {
  const errors = [];
  const jsFiles = await findFilesWithExt(assetsJsDir, ['.js']);
  const cssFiles = await findFilesWithExt(assetsCssDir, ['.css']);

  for (const filePath of [...jsFiles, ...cssFiles]) {
    const raw = await readCached(filePath, fileCache);
    if (/\/\/\s*---|\/\*\s*---/.test(raw)) {
      errors.push([toPosixRel(root, filePath), 'decorative comment found']);
    }
  }

  for (const filePath of cssFiles) {
    const raw = await readCached(filePath, fileCache);
    if (/@(?:mixin|include)\b|\bunquote\(/.test(raw)) {
      errors.push([toPosixRel(root, filePath), 'Sass-only syntax found in pure CSS asset']);
    }
  }

  if (await pathExists(path.join(root, 'assets', 'scss'))) {
    errors.push(['assets/scss', 'legacy assets/scss directory should be removed (use assets/css/)']);
  }

  return errors;
}

module.exports = {
  parseIconSpec,
  loadDeclaredIcons,
  auditIcons,
  auditLayouts,
  auditPartialContracts,
  auditDomBindings,
  auditAssets,
};
