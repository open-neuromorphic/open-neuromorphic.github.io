"use strict";

const fs = require('fs/promises');
const path = require('path');
const matter = require('gray-matter');
const toml = require('@iarna/toml');
const { pathExists, findFilesWithExt, toPosixRel } = require('../utils');
const { extractTomlLinksFromObject } = require('./configAndData');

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

async function auditIcons(root, layoutFiles) {
  const { errors, declared } = await loadDeclaredIcons(root);
  if (declared.size === 0 && errors.length > 0) return { errors, declared };

  const checkIconString = (src, rawIcon) => {
    const { style, name } = parseIconSpec(rawIcon);
    if (name && !declared.has(`${style}:${name}`)) {
      errors.push([src, `icon ${JSON.stringify(rawIcon)} (${style}:${name}) is not registered in data/used_icons.yml`]);
    }
  };

  for (const relToml of ['config/_default/menus.en.toml', 'data/homepage.toml']) {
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

  const iconCallRe = /partial\s+"icon\.html"\s+\(dict\b((?:[^()]|\([^()]*\))*)\)/g;
  const dictRe = /\(dict\b([^()]*)\)/g;
  const indirectPairs = [
    [/"style"\s+"(solid|regular|brands)"/, /"icon"\s+"([a-z0-9-]+)"/],
    [/"icon_style"\s+"(solid|regular|brands)"/, /"icon_name"\s+"([a-z0-9-]+)"/],
  ];

  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    const raw = await fs.readFile(filePath, 'utf8');
    let match;
    while ((match = iconCallRe.exec(raw)) !== null) {
      const args = match[1];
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
    while ((match = dictRe.exec(raw)) !== null) {
      const args = match[1];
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

async function auditLayouts(root, partialsDir, layoutFiles) {
  const errors = [];
  const partialRe = /\{\{-?\s*(?:partial|partialCached)\s+"([^"]+)"/g;

  for (const filePath of layoutFiles) {
    const rel = toPosixRel(root, filePath);
    const raw = await fs.readFile(filePath, 'utf8');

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
    if (rel.startsWith('layouts/_partials/')) {
      if (!raw.includes('INPUT CONTRACT')) {
        errors.push([rel, 'partial is missing INPUT CONTRACT header']);
      }
      const stripped = raw.replace(/\{\{-?\/\*[\s\S]*?\*\/-?\}\}/g, '');
      const returns = stripped.match(/\{\{-?\s*return\b/g) || [];
      if (returns.length > 1) {
        errors.push([rel, `partial has ${returns.length} return statements (Hugo allows at most 1)`]);
      }
    }

    let match;
    while ((match = partialRe.exec(raw)) !== null) {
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

async function auditAssets(root, assetsJsDir, assetsCssDir) {
  const errors = [];
  const jsFiles = await findFilesWithExt(assetsJsDir, ['.js']);
  const cssFiles = await findFilesWithExt(assetsCssDir, ['.css']);

  for (const filePath of [...jsFiles, ...cssFiles]) {
    const raw = await fs.readFile(filePath, 'utf8');
    if (/\/\/\s*---|\/\*\s*---/.test(raw)) {
      errors.push([toPosixRel(root, filePath), 'decorative comment found']);
    }
  }

  for (const filePath of cssFiles) {
    const raw = await fs.readFile(filePath, 'utf8');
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
  auditAssets,
};
