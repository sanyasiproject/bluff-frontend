// Saves the invite preview pictures (public/og/<kind>.jpg, 1200×630) from the dev page ?ogCard=<kind>
// usage: npm run dev, then node tools/og-images.mjs [http://localhost:5173]  (macOS: JPEGs are made with sips)
// needs Playwright (npx playwright install chromium); set PLAYWRIGHT_DIR to a node_modules folder that has it if it isn't installed here
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { fileURLToPath } from 'url';

const origin = process.argv[2] || 'http://localhost:5173';
const KINDS = ['ludo', 'bluff', 'crazy7', 'rang', 'snakes', 'rmcs', 'darts', 'dots', 'colorwar', 'fruit', 'spikes', 'chess', 'carrom', 'bomb', 'seabattle', 'gomoku', 'uttt', 'wordhunt', 'default'];

const require = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/` : import.meta.url);
const { chromium } = require('playwright');
const out = fileURLToPath(new URL('../public/og/', import.meta.url));
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'og-'));

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const kind of KINDS) {
  await page.goto(`${origin}/?ogCard=${kind}`);
  await page.waitForSelector('.og-card');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const png = join(tmp, `${kind}.png`);
  await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  // chat apps drop big previews: a compressed JPEG, and no PNG left behind
  const jpg = join(out, `${kind}.jpg`);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], { stdio: 'ignore' });
  rmSync(join(out, `${kind}.png`), { force: true });
  console.log('saved', `${kind}.jpg`, Math.round(statSync(jpg).size / 1024), 'KB');
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
