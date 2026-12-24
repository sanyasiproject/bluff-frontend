// "See how to play" samples: every case is short, its sums are right, the signs match the points, it draws, and every line has Hindi. Run: npm run test:learn
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import type { LearnGame } from '../src/learn/types.ts';

const KINDS = ['barsaat', 'chess', 'hadd', 'hawa', 'jhoomar'];
let vite: ViteDevServer;
let translate: (text: string) => string | null;

before(async () => {
  // the boards belong to the page: just enough of one for their modules to load
  const page = { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), location: { search: '', hostname: 'localhost' }, history: { state: null } };
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  for (const [k, v] of Object.entries({ window: { ...page, localStorage: store, sessionStorage: store }, history: page.history, localStorage: store, sessionStorage: store, matchMedia: page.matchMedia, Element: class {} })) if (!(k in globalThis)) Object.defineProperty(globalThis, k, { value: v, configurable: true });
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  translate = (await vite.ssrLoadModule('/src/lib/i18n/translate.ts')).translateLine;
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

for (const kind of KINDS)
  test(`${kind}: every case`, async () => {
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
    // numbers and signs alone need no Hindi
    for (const line of lines) if (/[A-Za-z]{2,}/.test(line) && /[A-Za-z]{2,}/.test((translate(line) ?? line).replace(/2 vs 2|\b[A-H][1-9]\b/g, ''))) bad.push(`no Hindi: ${line}`);
    assert.deepEqual(bad, []);
  });
