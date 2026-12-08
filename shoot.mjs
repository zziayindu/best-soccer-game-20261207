// EMBER DERBY — screenshot driver. Serves game/ locally, opens each staged
// scene in headless Chromium, waits for window.__shotReady, saves a JPEG.
// Usage: node shoot.mjs [shots.json path] — reads { base, shots: [{name, url}] }.
import { chromium } from '/home/hatch/workspace/address-src/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const SHOTS = resolve(process.argv[2] || 'shots.json');
const spec = JSON.parse(await readFile(SHOTS, 'utf8'));
const ROOT = resolve(spec.root || 'game');
const PORT = spec.port || 8123;

const server = spawn(process.execPath, ['serve.mjs', ROOT, String(PORT)], { stdio: 'inherit' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch('http://127.0.0.1:' + PORT + '/index.html');
      if (res.ok) return;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('serve.mjs did not come up on port ' + PORT);
}

let failed = false;
try {
  await waitForServer();
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const shot of spec.shots) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto('http://127.0.0.1:' + PORT + '/' + shot.url, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
      await sleep(250);
      const out = resolve(shot.file);
      await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
      const selftest = await page.evaluate(() => window.__selftest || null);
      console.log('shoot.mjs: ' + shot.file + ' saved' +
        (selftest ? ' selftest=' + JSON.stringify(selftest) : '') +
        (errors.length ? ' PAGE-ERRORS: ' + errors.join(' | ') : ''));
      if (errors.length) failed = true;
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
if (failed) { console.error('shoot.mjs: page errors seen — see above'); process.exit(1); }
console.log('shoot.mjs: all shots done');
