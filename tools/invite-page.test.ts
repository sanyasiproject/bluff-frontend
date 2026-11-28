// Tests for the invite preview function (api/i.ts); run: npm run test:invite (Node's test runner, no extra packages)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import handler, { cleanName, OG_GAMES, originOf, parseInvite, renderInvite } from '../api/i.ts';

const ORIGIN = 'https://bluff-frontend.vercel.app';
const meta = (html: string, prop: string) => html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`))?.[1];

function run(url: string, headers: Record<string, string> = { host: 'bluff-frontend.vercel.app' }) {
  const out = { statusCode: 0, headers: {} as Record<string, string>, body: '' };
  handler({ url, headers }, { set statusCode(v: number) { out.statusCode = v; }, get statusCode() { return out.statusCode; }, setHeader: (k: string, v: string) => (out.headers[k.toLowerCase()] = v), end: (b?: string) => (out.body = b ?? '') });
  return out;
}

test('every catalog game has a name, tagline and picture', () => {
  const types = readFileSync(new URL('../src/types.ts', import.meta.url), 'utf8');
  const catalog = [...types.matchAll(/kind: '([a-z0-9]+)', name: '([^']+)', emoji: '[^']*', tagline: '([^']+)'/g)];
  assert.ok(catalog.length >= 18);
  for (const [, kind, name, tagline] of catalog) {
    assert.deepEqual(OG_GAMES[kind], [name, tagline], kind);
    assert.ok(existsSync(new URL(`../public/og/${kind}.jpg`, import.meta.url)), `og/${kind}.jpg`);
  }
  assert.ok(existsSync(new URL('../public/og/default.jpg', import.meta.url)));
});

test('each game gets its own tags and picture', () => {
  for (const [kind, [name]] of Object.entries(OG_GAMES)) {
    const html = run(`/i/${kind}/ABCD?by=Priya`).body;
    assert.equal(meta(html, 'og:title'), escape(`Priya invited you to play ${name} · Game Baithak`));
    assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/${kind}.jpg`);
    assert.equal(meta(html, 'og:url'), `${ORIGIN}/i/${kind}/ABCD`);
    assert.match(meta(html, 'og:description')!, /Room ABCD\./);
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
  }
});

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#39;');

test('redirects to the room with its PIN, by meta refresh and script', () => {
  const res = run('/i/ludo/abcd?by=Priya&pin=1234');
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['content-type'], /text\/html/);
  assert.match(res.body, /<meta http-equiv="refresh" content="0;url=\/\?room=ABCD&amp;pin=1234">/);
  assert.match(res.body, /<meta name="go" content="\/\?room=ABCD&amp;pin=1234">/);
  assert.match(res.body, /<script src="\/go.js"><\/script>/);
  assert.doesNotMatch(res.body, /<script>[^<]/, 'no inline script');
  assert.match(res.headers['content-security-policy'], /script-src 'self'/);
});

test('the rewrite form (?kind=&code=) works the same', () => {
  const a = run('/i/chess/QWER?by=Ravi');
  const b = run('/api/i?kind=chess&code=QWER&by=Ravi');
  assert.equal(a.body, b.body);
});

test('names are escaped, stripped of HTML and kept short', () => {
  assert.equal(cleanName('<script>alert(1)</script>Priya'), 'alert');
  assert.equal(cleanName('<b>Priya</b> Sharma'), 'Priya');
  assert.equal(cleanName('"><img src=x onerror=alert(1)>'), null);
  assert.equal(cleanName('प्रिया शर्मा'), 'प्रिया');
  assert.equal(cleanName('A'.repeat(50)), 'A'.repeat(20));
  assert.equal(cleanName("O'Neil"), "O'Neil");
  const html = run(`/i/ludo/ABCD?by=${encodeURIComponent('<img src=x onerror=alert(1)>"Raj')}`).body;
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /onerror/);
  const odd = run(`/i/ludo/ABCD?by=${encodeURIComponent("O'Neil")}`).body;
  assert.match(odd, /O&#39;Neil invited you/);
});

test('bad values are dropped: unknown game, bad code, bad PIN', () => {
  const html = run('/i/nope/ABCD?pin=12a4').body;
  assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/default.jpg`);
  assert.equal(meta(html, 'og:title'), "You&#39;re invited to play · Game Baithak");
  assert.match(html, /url=\/\?room=ABCD">/);
  const noCode = run('/i/ludo/AB1D').body;
  assert.match(noCode, /content="0;url=\/">/);
  assert.deepEqual(parseInvite('/i/LUDO/abcd?pin=12345'), { kind: 'ludo', code: 'ABCD', pin: null, by: null });
});

test('origin comes from the forwarded host, never from junk', () => {
  assert.equal(originOf({ 'x-forwarded-host': 'preview-x.vercel.app', 'x-forwarded-proto': 'https' }), 'https://preview-x.vercel.app');
  assert.equal(originOf({ host: 'localhost:3000', 'x-forwarded-proto': 'http' }), 'http://localhost:3000');
  assert.equal(originOf({ host: 'evil.com/"><script>' }), ORIGIN);
  assert.equal(renderInvite(parseInvite('/i/ludo/ABCD'), ORIGIN).includes('You&#39;re invited to play Ludo'), true);
});
