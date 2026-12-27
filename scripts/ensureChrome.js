"use strict";

const fs = require('fs');
const { execSync } = require('child_process');
const puppeteer = require('puppeteer');

const DEFAULT_HEADLESS_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
];

const SYSTEM_CHROME_FALLBACK = '/usr/bin/google-chrome-stable';

function tryExecutablePath(opts) {
  try {
    const p = opts === undefined ? puppeteer.executablePath() : puppeteer.executablePath(opts);
    return p && fs.existsSync(p) ? p : '';
  } catch {
    return '';
  }
}

function resolveHeadlessLaunchOptions(overrides = {}) {
  const envPath = process.env.PUPPETEER_EXECUTABLE_PATH;
  let executablePath = '';
  let headless = 'shell';

  if (envPath && fs.existsSync(envPath)) {
    executablePath = envPath;
    headless = envPath.includes('headless-shell') ? 'shell' : true;
  } else {
    const shellPath = tryExecutablePath({ headless: 'shell' });
    if (shellPath) {
      executablePath = shellPath;
      headless = 'shell';
    } else {
      const chromePath = tryExecutablePath({ headless: true });
      if (chromePath) {
        executablePath = chromePath;
        headless = true;
      } else if (fs.existsSync(SYSTEM_CHROME_FALLBACK)) {
        executablePath = SYSTEM_CHROME_FALLBACK;
        headless = true;
      }
    }
  }

  const launchOpts = {
    headless,
    args: DEFAULT_HEADLESS_ARGS,
    ...overrides,
  };
  if (executablePath && !overrides.executablePath) {
    launchOpts.executablePath = executablePath;
  }
  return launchOpts;
}

async function launchHeadlessBrowser(overrides = {}) {
  return puppeteer.launch(resolveHeadlessLaunchOptions(overrides));
}

if (require.main === module) {
  const shellPath = tryExecutablePath({ headless: 'shell' });
  if (shellPath) {
    console.log(`Puppeteer chrome-headless-shell already installed at ${shellPath}`);
    process.exit(0);
  }
  console.log('Installing Puppeteer chrome-headless-shell binary...');
  execSync('npx puppeteer browsers install chrome-headless-shell', { stdio: 'inherit' });
}

module.exports = {
  DEFAULT_HEADLESS_ARGS,
  resolveHeadlessLaunchOptions,
  launchHeadlessBrowser,
};
