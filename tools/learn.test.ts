// "See how to play" samples: every game has one, every case is short, its sums are right, the signs match the points, it draws, and every line has Hindi. Run: npm run test:learn (one game: LEARN=ludo npm run test:learn)
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import type { Dict, Pattern } from '../src/lib/i18n/types.ts';
import type { LearnGame, Talk } from '../src/learn/types.ts';
import type { GameInfo } from '../src/types.ts';

const KINDS = readdirSync(new URL('../src/learn/boards/', import.meta.url)).map((f) => f.replace('.tsx', ''));
let vite: ViteDevServer;
let hindi: { translateLine: (text: string) => string | null; addHindi: (more: Dict, patterns: Pattern[]) => void };
let words: { HI_DICT: Map<string, string>; HI_PATTERNS: Pattern[] };

before(async () => {
  // the boards belong to the page: just enough of one for their modules to load
  const page = { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), location: { search: '', hostname: 'localhost' }, history: { state: null } };
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  for (const [k, v] of Object.entries({ window: { ...page, localStorage: store, sessionStorage: store }, history: page.history, localStorage: store, sessionStorage: store, matchMedia: page.matchMedia, Element: class {} })) if (!(k in globalThis)) Object.defineProperty(globalThis, k, { value: v, configurable: true });
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  hindi = (await vite.ssrLoadModule('/src/lib/i18n/translate.ts')) as typeof hindi;
  words = (await vite.ssrLoadModule('/src/lib/i18n/hi.ts')) as typeof words;
});
after(() => vite.close());

/** "2 squares × 3 = 6" → the number of each side; NaN: not a sum */
const value = (text: string): number => {
  const sum = text.replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/½/g, '0.5').replace(/⅓/g, '(1/3)').replace(/,/g, '').replace(/[^0-9+\-*/.()]/g, '');
  try {
    return Number(Function(`return (${sum})`)());
  } catch {
    return NaN;
  }
};
const near = (a: number, b: number) => Math.abs(a - b) <= 0.06;

test('every game has a sample', async () => {
  const { GAME_CATALOG } = (await vite.ssrLoadModule('/src/types.ts')) as { GAME_CATALOG: readonly GameInfo[] };
  const { hasLearn } = (await vite.ssrLoadModule('/src/learn/index.ts')) as { hasLearn: (kind: string) => boolean };
  assert.deepEqual(GAME_CATALOG.map((g) => g.kind).filter((k) => !KINDS.includes(k) || !hasLearn(k)), []);
});

test('the voice: words for every picture, in English and in Hindi', async () => {
  const bad: string[] = [];
  for (const kind of KINDS) {
    if (process.env.LEARN && process.env.LEARN !== kind) continue;
    const game: LearnGame = (await vite.ssrLoadModule(`/src/learn/games/${kind}.ts`)).default;
    const { loadTalk } = (await vite.ssrLoadModule('/src/learn/index.ts')) as { loadTalk: (kind: string) => Promise<Talk | null> };
    const talk = await loadTalk(kind);
    if (!talk) bad.push(`${kind}: not in learn/index.ts`);
    if (Object.keys(talk ?? {}).join() !== game.cases.map((c) => c.id).join()) bad.push(`${kind}: other cases than the sample`);
    for (const c of game.cases) {
      if (talk?.[c.id]?.length !== c.steps.length) bad.push(`${kind} ${c.id}: ${talk?.[c.id]?.length} texts for ${c.steps.length} pictures`);
      talk?.[c.id]?.forEach(([en, hi], i) => {
        // digits and signs are read out differently on every phone; a dot inside a sentence would cut it
        if (!/^[A-Z][A-Za-z’'‘,.:!? -]+[.!?]$/.test(en)) bad.push(`${kind} ${c.id}.${i}: English "${en}"`);
        if (!/^[\u0900-\u097F,!? -]+[।!?]$/.test(hi)) bad.push(`${kind} ${c.id}.${i}: Hindi "${hi}"`);
        if (en.length > 200 || hi.length > 200) bad.push(`${kind} ${c.id}.${i}: too long (${en.length}, ${hi.length})`);
      });
    }
  }
  assert.deepEqual(bad, []);
});

test('the speeds: iPhones and Safari get a smaller number, or 2x would sound like 4x', async () => {
  const { rateOf } = (await vite.ssrLoadModule('/src/learn/voice.ts')) as { rateOf: (speed: number, vendor?: string) => number };
  const { SPEEDS } = (await vite.ssrLoadModule('/src/learn/player.ts')) as { SPEEDS: number[] };
  assert.deepEqual(SPEEDS.map((x) => Number(rateOf(x, 'Google Inc.').toFixed(3))), [0.95, 1.188, 1.425, 1.9]);
  assert.deepEqual(SPEEDS.map((x) => Number(rateOf(x, 'Apple Computer, Inc.').toFixed(3))), [0.95, 1.083, 1.167, 1.333]);
});

for (const kind of KINDS)
  test(`${kind}: every case`, { skip: !!process.env.LEARN && process.env.LEARN !== kind }, async () => {
    const game: LearnGame = (await vite.ssrLoadModule(`/src/learn/games/${kind}.ts`)).default;
    const bad: string[] = [];
    const lines = new Set([game.goal, ...game.seats.map((s) => s.name)]);
    assert.equal(game.kind, kind);
    assert.equal(game.cases[0].group, 'How to play');
    assert.equal(new Set(game.cases.map((c) => c.id)).size, game.cases.length, 'two cases share an id');
    for (const c of game.cases) {
      lines.add(c.title).add(c.group);
      if (c.count) lines.add(c.count);
      if (c.title.length > 34) bad.push(`${c.id}: a long title`);
      if (c.steps.length < 1 || c.steps.length > 6) bad.push(`${c.id}: ${c.steps.length} pictures`);
      c.steps.forEach((s, i) => {
        const at = `${c.id}.${i}`;
        const was = c.steps[i - 1]?.score;
        lines.add(s.say);
        if (s.sum) lines.add(s.sum);
        s.pops?.forEach((p) => lines.add(p.text));
        if (s.say.length > 118) bad.push(`${at}: a long line`);
        const [left, right] = (s.sum ?? '').split('=').map(value);
        if (right !== undefined && !Number.isNaN(left) && !Number.isNaN(right) && !near(left, right)) bad.push(`${at}: wrong sum "${s.sum}"`);
        if (s.score && s.score.length > game.seats.length) bad.push(`${at}: more points than players`);
        if (was && s.score)
          s.score.forEach((now, seat) => {
            const signs = (s.pops ?? []).filter((p) => p.seat === seat).reduce((sum, p) => sum + value(p.text), 0);
            if (signs && !near(now - was[seat], signs) && !near(now, signs)) bad.push(`${at}: seat ${seat} goes ${was[seat]} → ${now}, the signs say ${signs}`);
          });
        // an impossible move throws here
        try {
          assert.ok(renderToString(createElement(game.Board, { scene: s.scene })).length > 100);
        } catch (e) {
          bad.push(`${at}: ${(e as Error).message}`);
        }
      });
    }
    // only this game's Hindi beside the app's own, as when its page opens; numbers and signs alone need none
    const own = (await vite.ssrLoadModule(`/src/lib/i18n/hi.learn.${kind}.ts`)) as { D: Dict; P: Pattern[] };
    const known = new Set(words.HI_DICT.keys());
    hindi.addHindi(own.D, own.P);
    for (const line of lines) if (/[A-Za-z]{2,}/.test(line) && /[A-Za-z]{2,}/.test((hindi.translateLine(line) ?? line).replace(/2 vs 2|\b[A-H][1-9]\b/g, ''))) bad.push(`no Hindi: ${line}`);
    for (const key of [...words.HI_DICT.keys()]) if (!known.has(key)) words.HI_DICT.delete(key);
    words.HI_PATTERNS.splice(0, own.P.length);
    assert.deepEqual(bad, []);
  });
