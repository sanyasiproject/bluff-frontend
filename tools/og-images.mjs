// Draws the chat preview pictures (public/og/<name>.jpg, 1200×630: every game, the default and the cups) from src/art/OgCard.tsx
// usage: npm run og-images [name …]  (no names: all of them; macOS: JPEGs are made with sips). The dev page ?ogCard=<name> shows one
// uses Playwright's headless browser if it's on this computer, else Google Chrome; CHROME=/path/to/chrome overrides it
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { CUP_ENTRIES } from '../api/i.ts';
import { CUP_PRIZE_FIRST, GAME_CATALOG } from '../src/types.ts';

const ALL = [...GAME_CATALOG.map((g) => g.kind), 'default', 'cup', ...CUP_PRIZE_FIRST.map((n) => `cup-${n}`), 'cup-entry', ...CUP_ENTRIES.map((n) => `cup-entry-${n}`)];
const args = process.argv.slice(2);
const names = args.length ? ALL.filter((n) => args.includes(n)) : ALL;

/** Playwright's headless shell: full Chrome's new headless mode cuts the bottom off the picture */
function headlessShell() {
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!existsSync(cache)) return undefined;
  for (const dir of readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse()) {
    for (const sub of readdirSync(join(cache, dir))) {
      const bin = join(cache, dir, sub, 'chrome-headless-shell');
      if (existsSync(bin)) return bin;
    }
  }
  return undefined;
}
const chrome = process.env.CHROME ?? headlessShell() ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p));
if (!chrome) throw new Error('No Chrome found; set CHROME=/path/to/chrome');

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'public', 'og');
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
// the card as a still page without the app's styles: drawing the live page takes minutes per picture (animations in a software browser)
const vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { OgCard } = await vite.ssrLoadModule('/src/art/OgCard.tsx');
  for (const name of names) {
    const page = join(tmp, `${name}.html`);
    const png = join(tmp, `${name}.png`);
    const jpg = join(out, `${name}.jpg`);
    writeFileSync(page, `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#120b2e}svg{display:block}</style></head><body>${renderToStaticMarkup(createElement(OgCard, { kind: name }))}</body></html>`);
    execFileSync(chrome, [...(chrome.includes('headless-shell') ? [] : ['--headless=new']), '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', `--screenshot=${png}`, `file://${page}`], { stdio: 'ignore', timeout: 30_000 });
    // chat apps drop big previews: a compressed JPEG
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], { stdio: 'ignore' });
    console.log('saved', `${name}.jpg`, Math.round(statSync(jpg).size / 1024), 'KB');
  }
} finally {
  await vite.close();
  rmSync(tmp, { recursive: true, force: true });
}
