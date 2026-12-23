// The result of a cup match keeps who played it (src/cups/keepPlayed.ts). Run: npm run test:cups
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepPlayed } from '../src/cups/keepPlayed.ts';

type View = Parameters<typeof keepPlayed>[1];
const p = (id: string) => ({ id, name: id.toUpperCase(), connected: true });
const view = (over: object): View => ({ code: 'ABCD', phase: 'over', cupMatch: { cupId: 'c', matchId: 'm1' }, players: [p('a'), p('b')], leftPlayers: [], ...over }) as unknown as View;
const names = (v: View) => v.players.map((x) => `${x.name}${x.connected ? '' : ' (away)'}`);

test('whoever moves on after the match stays on its result', () => {
  const ended = view({});
  const left = keepPlayed(ended, view({ players: [p('a')] }));
  assert.deepEqual(names(left), ['A', 'B (away)']);
  // and on every update after that
  assert.deepEqual(names(keepPlayed(left, view({ players: [p('a')] }))), ['A', 'B (away)']);
  // back again: shown once, here
  assert.deepEqual(names(keepPlayed(left, view({}))), ['A', 'B']);
  // left in the same moment the match ended
  assert.deepEqual(names(keepPlayed(view({ phase: 'playing' }), view({ players: [p('a')] }))), ['A', 'B (away)']);
});

test('everywhere else the list is exactly what the server says', () => {
  const alone = { players: [p('a')] };
  const same = (prev: View | null, next: View) => assert.equal(keepPlayed(prev, next), next);
  same(null, view(alone));
  same(view({}), view({}));
  same(view({ cupMatch: null }), view({ ...alone, cupMatch: null }));
  same(view({}), view({ ...alone, phase: 'playing' }));
  same(view({}), view({ ...alone, phase: 'lobby' }));
  same(view({ phase: 'lobby' }), view(alone));
  same(view({ code: 'WXYZ' }), view(alone));
  // walked out mid-game: the server's own list of who left has them
  same(view({ phase: 'playing' }), view({ ...alone, leftPlayers: [p('b')] }));
});
