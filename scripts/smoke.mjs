// Smoke test: opens the built page in headless Chromium, plays the first shot of a few holes and saves screenshots.
// Usage: npm run build && node scripts/smoke.mjs [courseIndex ...]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import http from 'http';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = path.resolve('screens'); fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.resolve('dist/index.html'), 'utf8');
const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); }).listen(4319);
const holes = process.argv.slice(2).map(Number); if (!holes.length) holes.push(0);
const quality = process.env.QUALITY || 'high';

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.addInitScript((q) => { localStorage.setItem('grand-tour-quality', q); localStorage.setItem('grand-tour-v2', JSON.stringify({ best: Object.fromEntries('pv cp au sa sh ng rcd rm oak pb mu me do rp shl kh car bb tb'.split(' ').map((k) => [k, { strokes: 4, date: '1 Dec 2026' }])) })); }, quality);
await page.goto('http://localhost:4319/', { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/hub.png` });
for (const i of holes) {
  const t0 = Date.now();
  await page.locator('#rows .play').nth(i).click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden, null, { timeout: 120000 });
  console.log(`hole ${i}: loaded in ${Date.now() - t0} ms`);
  await page.waitForTimeout(4000); await page.screenshot({ path: `${out}/${i}-arrive.png` });
  await page.click('#walkBtn'); await page.waitForTimeout(6000); await page.screenshot({ path: `${out}/${i}-flyover.png` });
  await page.click('#teeOff'); await page.waitForTimeout(3500); await page.screenshot({ path: `${out}/${i}-address.png` });
  await page.mouse.move(640, 420); await page.mouse.down(); await page.mouse.move(645, 560, { steps: 10 }); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${i}-aim.png` });
  await page.mouse.up(); await page.waitForTimeout(2500); await page.screenshot({ path: `${out}/${i}-flight.png` });
  await page.waitForTimeout(9000); await page.screenshot({ path: `${out}/${i}-next.png` });
  await page.click('#backBtn'); await page.waitForTimeout(800);
}
console.log(errors.length ? errors.slice(0, 20).join('\n') : 'no errors');
await browser.close(); server.close();
