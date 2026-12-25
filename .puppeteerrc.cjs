const { join } = require('path');

/**
 * @type {import("puppeteer").Configuration}
 */
module.exports = {
  // Download only chrome-headless-shell into the local workspace cache so CI and
  // local installs stay lean and avoid desktop Chrome tab-occlusion deadlocks.
  cacheDirectory: join(__dirname, '.cache', 'puppeteer'),
  chrome: {
    skipDownload: true,
  },
  chromeHeadlessShell: {
    skipDownload: false,
  },
};
