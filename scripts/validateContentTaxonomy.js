/* jshint node: true */
/* jshint esversion: 8 */
"use strict";

require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const matter = require('gray-matter');
const { findMarkdownFiles } = require('./lib/utils');

async function getCascadedType(filePath, contentRoot, indexCache) {
  let dir = path.dirname(path.resolve(filePath));
  while (true) {
    if (!indexCache.has(dir)) {
      const idxPath = path.join(dir, '_index.md');
      let fm = null;
      try {
        const raw = await fs.readFile(idxPath, 'utf8');
        fm = matter(raw).data || {};
      } catch (e) {
        fm = null;
      }
      indexCache.set(dir, fm);
    }
    const fm = indexCache.get(dir);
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
    const parent = path.dirname(dir);
    if (dir === contentRoot || parent === dir) {
      break;
    }
    dir = parent;
  }
  return null;
}

async function validate() {
  const contentRoot = path.resolve(process.cwd(), 'content');
  const swCatRaw = await fs.readFile(path.join(process.cwd(), 'data/taxonomies/software-categories.json'), 'utf8');
  const hwCatRaw = await fs.readFile(path.join(process.cwd(), 'data/taxonomies/hardware-categories.json'), 'utf8');
  const validSwCats = new Set(Object.keys(JSON.parse(swCatRaw)));
  const validHwCats = new Set(Object.keys(JSON.parse(hwCatRaw)));

  const files = await findMarkdownFiles(contentRoot);
  const indexCache = new Map();
  let errors = 0;

  for (const file of files) {
    if (file.endsWith('_index.md')) {
      continue;
    }

    try {
      const content = await fs.readFile(file, 'utf8');
      const parsed = matter(content);

      if (!parsed.data) {
        continue;
      }

      const type = parsed.data.type || await getCascadedType(file, contentRoot, indexCache);
      const cat = parsed.data.category;

      if (type === 'neuromorphic-software') {
        if (!cat) {
          console.error(`❌ [Missing Category] ${file}`);
          errors++;
        } else if (!validSwCats.has(cat)) {
          console.error(`❌ [Invalid Category] ${file}: "${cat}" is not in software-categories.json`);
          errors++;
        }
      } else if (type === 'neuromorphic-hardware') {
        if (!cat) {
          console.error(`❌ [Missing Category] ${file}`);
          errors++;
        } else if (!validHwCats.has(cat)) {
          console.error(`❌ [Invalid Category] ${file}: "${cat}" is not in hardware-categories.json`);
          errors++;
        }
      }
    } catch (e) {
      console.error(`❌ [Malformed Frontmatter] ${file}: ${e.message}`);
      errors++;
    }
  }

  if (errors > 0) {
    console.error(`\nValidation failed with ${errors} error(s).`);
    process.exit(1);
  } else {
    console.log('✅ Taxonomy validation passed.');
  }
}

validate().catch(e => {
  console.error("🔥 Error executing validation:", e);
  process.exit(1);
});
