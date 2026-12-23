// Tests for the invite preview function (api/i.ts); run: npm run test:invite (Node's test runner, no extra packages)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import handler, { cleanCupName, cleanName, cleanUser, CUP_ENTRIES, CUP_TOPS, ENTRY_LIMITS, OG_GAMES, originOf, parseInvite, renderInvite } from '../api/i.ts';
import { COIN_RULES_MAX, CUP_PRIZE_FIRST, CUPS, FRIEND_REWARD, GAME_CATALOG } from '../src/types.ts';

const ORIGIN = 'https://bluff-frontend.vercel.app';
const meta = (html: string, prop: string) => html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`))?.[1];

function run(url: string, headers: Record<string, string> = { host: 'bluff-frontend.vercel.app' }) {
  const out = { statusCode: 0, headers: {} as Record<string, string>, body: '' };
  handler({ url, headers }, { set statusCode(v: number) { out.statusCode = v; }, get statusCode() { return out.statusCode; }, setHeader: (k: string, v: string) => (out.headers[k.toLowerCase()] = v), end: (b?: string) => (out.body = b ?? '') });
  return out;
}

test('every catalog game has a name, tagline and picture', () => {
  for (const g of GAME_CATALOG) {
    assert.deepEqual(OG_GAMES[g.kind], [g.name, g.tagline], g.kind);
    assert.ok(existsSync(new URL(`../public/og/${g.kind}.jpg`, import.meta.url)), `og/${g.kind}.jpg`);
  }
  assert.equal(Object.keys(OG_GAMES).length, GAME_CATALOG.length);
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
  assert.deepEqual(parseInvite('/i/LUDO/abcd?pin=12345'), { kind: 'ludo', code: 'ABCD', pin: null, by: null, user: null });
});

test('origin comes from the forwarded host, never from junk', () => {
  assert.equal(originOf({ 'x-forwarded-host': 'preview-x.vercel.app', 'x-forwarded-proto': 'https' }), 'https://preview-x.vercel.app');
  assert.equal(originOf({ host: 'localhost:3000', 'x-forwarded-proto': 'http' }), 'http://localhost:3000');
  assert.equal(originOf({ host: 'evil.com/"><script>' }), ORIGIN);
  assert.equal(renderInvite(parseInvite('/i/ludo/ABCD'), ORIGIN).includes('You&#39;re invited to play Ludo'), true);
});

// ---------- cups, "bring a friend" and the calendar file (the same tests in both apps) ----------

test('a cup link shows who invites, the cup, its game and its prize', () => {
  const html = run('/i/cup/ABCDE?by=Ravi&u=ravi_07&n=Diwali%20Cup&g=darts&p=24000').body;
  assert.equal(meta(html, 'og:title'), '🏆 Ravi invited you to Diwali Cup · Game Baithak');
  assert.equal(meta(html, 'og:description'), 'Win up to 24,000 coins at Darts. Free entry. Tap to join, no download. Code ABCDE.');
  assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/cup-24000.jpg`);
  assert.equal(meta(html, 'og:url'), `${ORIGIN}/i/cup/ABCDE?n=Diwali+Cup&amp;g=darts&amp;p=24000`);
  assert.match(html, /content="0;url=\/\?cup=ABCDE&amp;by=Ravi&amp;u=ravi_07&amp;n=Diwali\+Cup&amp;g=darts&amp;p=24000">/);
  assert.equal(run('/api/i?kind=cup&code=abcde&by=Ravi&u=ravi_07&n=Diwali%20Cup&g=darts&p=24000').body, html);
});

test('a cup with an entry says so in the text and the picture', () => {
  const html = run('/i/cup/ABCDE?by=Ravi&u=ravi_07&n=Diwali%20Cup&g=darts&p=26500&e=500').body;
  assert.equal(meta(html, 'og:title'), '🏆 Ravi invited you to Diwali Cup · Game Baithak');
  assert.equal(meta(html, 'og:description'), 'Win up to 26,500 coins at Darts. Entry 500 coins. Tap to join, no download. Code ABCDE.');
  assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/cup-entry-500.jpg`);
  assert.equal(meta(html, 'og:url'), `${ORIGIN}/i/cup/ABCDE?n=Diwali+Cup&amp;g=darts&amp;p=26500&amp;e=500`);
  assert.match(html, /content="0;url=\/\?cup=ABCDE&amp;by=Ravi&amp;u=ravi_07&amp;n=Diwali\+Cup&amp;g=darts&amp;p=26500&amp;e=500">/);
  // an amount without its own picture: the text says it, the picture doesn't
  const own = run('/i/cup/ABCDE?e=2500').body;
  assert.equal(meta(own, 'og:description'), 'A cup with friends. Entry 2,500 coins. Tap to join, no download. Code ABCDE.');
  assert.equal(meta(own, 'og:image'), `${ORIGIN}/og/cup-entry.jpg`);
});

test('an odd entry in a link is dropped, and the prize with it', () => {
  for (const e of ['', '0', '5', '-500', '1e3', '12.5', '1000001', '%3Cb%3E500']) {
    const html = run(`/i/cup/ABCDE?p=26500&e=${e}`).body;
    assert.equal(meta(html, 'og:description'), 'A cup with friends. Free entry. Tap to join, no download. Code ABCDE.', e);
    assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/cup.jpg`, e);
    assert.match(html, /content="0;url=\/\?cup=ABCDE">/, e);
  }
  // more than all the prizes and entries together, or less than one entry
  for (const p of ['258001', '499']) assert.match(run(`/i/cup/ABCDE?p=${p}&e=500`).body, /content="0;url=\/\?cup=ABCDE&amp;e=500">/, p);
});

test('a cup link with nothing but its code still works', () => {
  const html = run('/i/cup/abcde').body;
  assert.equal(meta(html, 'og:title'), '🏆 You&#39;re invited to a cup · Game Baithak');
  assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/cup.jpg`);
  assert.match(html, /content="0;url=\/\?cup=ABCDE">/);
});

test('odd values in a cup link are dropped', () => {
  const html = run(`/i/cup/ABCDE?n=${encodeURIComponent('"><img src=x onerror=alert(1)>Holi <b>Cup</b>')}&g=nope&p=999999&u=${encodeURIComponent('Bad User!')}`).body;
  assert.doesNotMatch(html, /<img|onerror|<b>/);
  assert.equal(meta(html, 'og:title'), '🏆 You&#39;re invited to Holi Cup · Game Baithak');
  assert.equal(meta(html, 'og:image'), `${ORIGIN}/og/cup.jpg`);
  assert.match(html, /content="0;url=\/\?cup=ABCDE&amp;n=Holi\+Cup">/);
  assert.equal(cleanCupName('A'.repeat(60))?.length, 32);
  assert.equal(cleanCupName('दिवाली कप 2026'), 'दिवाली कप 2026');
  assert.equal(cleanUser('ravi_07'), 'ravi_07');
  assert.equal(cleanUser('Ravi'), null);
});

test('every prize a cup can give has its picture', () => {
  assert.deepEqual([...CUP_TOPS], [...CUP_PRIZE_FIRST]);
  for (const name of ['cup', ...CUP_TOPS.map((t) => `cup-${t}`)]) assert.ok(existsSync(new URL(`../public/og/${name}.jpg`, import.meta.url)), `public/og/${name}.jpg`);
});

test('entries have their pictures, and their limits are the app\'s', () => {
  for (const name of ['cup-entry', ...CUP_ENTRIES.map((n) => `cup-entry-${n}`)]) assert.ok(existsSync(new URL(`../public/og/${name}.jpg`, import.meta.url)), `public/og/${name}.jpg`);
  assert.deepEqual({ ...ENTRY_LIMITS }, { min: CUPS.entryMin, max: COIN_RULES_MAX.cupEntry, people: CUPS.maxSolo });
});

test('a "bring a friend" link opens the app and says who sent it', () => {
  const html = run('/i/friend/ravi_07?by=Ravi').body;
  assert.equal(meta(html, 'og:title'), 'Ravi wants to play with you · Game Baithak');
  assert.match(meta(html, 'og:description') ?? '', new RegExp(`${FRIEND_REWARD.welcome.toLocaleString('en-IN')} coins after your first full game`));
  assert.match(html, /content="0;url=\/\?u=ravi_07&amp;by=Ravi">/);
  assert.match(run('/i/friend/x!').body, /content="0;url=\/">/);
});

test('a room link passes the sharer on, for the reward', () => {
  assert.match(run('/i/ludo/ABCD?by=Priya&u=priya&pin=1234').body, /content="0;url=\/\?room=ABCD&amp;pin=1234&amp;by=Priya&amp;u=priya">/);
  assert.match(run('/i/ludo/ABCD?by=Priya').body, /content="0;url=\/\?room=ABCD">/);
});

test('the calendar file has the time, a reminder and the link', () => {
  const at = Date.UTC(2026, 11, 24, 15, 30);
  const r = run(`/i/cup/ABCDE.ics?n=${encodeURIComponent('Diwali, Cup')}&at=${at}&end=${at + 3_600_000}`);
  assert.match(r.headers['content-type'], /^text\/calendar/);
  const lines = r.body.split('\r\n');
  for (const want of ['BEGIN:VCALENDAR', 'DTSTART:20261224T153000Z', 'DTEND:20261224T163000Z', 'SUMMARY:🏆 Diwali Cup · Game Baithak', `URL:${ORIGIN}/i/cup/ABCDE`, 'TRIGGER:-PT15M', 'END:VCALENDAR'])
    assert.ok(lines.includes(want), want);
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75), 'lines of at most 75 bytes');
  // a long Hindi name is cut into short lines and reads back whole
  const long = 'दिवाली की रात का बड़ा लूडो कप';
  const folded = run(`/i/cup/ABCDE.ics?n=${encodeURIComponent(long)}&at=${at}&end=${at + 1}`).body;
  assert.ok(folded.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(folded.replace(/\r\n /g, '').includes(`SUMMARY:🏆 ${long} · Game Baithak`));
  // odd times: the cup's page instead of a file
  for (const q of ['', '?at=1&end=2', `?at=${at}&end=${at}`, `?at=${at}&end=${at + 9 * 86_400_000}`]) assert.match(run(`/i/cup/ABCDE.ics${q}`).headers['content-type'], /text\/html/, q);
});
