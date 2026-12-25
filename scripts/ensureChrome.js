"use strict";

const fs = require('fs');
const { execSync } = require('child_process');
const puppeteer = require('puppeteer');

let chromePath = '';
try {
  chromePath = puppeteer.executablePath();
} catch {}

if (chromePath && fs.existsSync(chromePath)) {
  console.log(`Puppeteer Chrome already installed at ${chromePath}`);
  process.exit(0);
}

console.log('Installing Puppeteer Chrome binary...');
execSync('npx puppeteer browsers install chrome', { stdio: 'inherit' });
