// Vercel Function at /i/<kind>/<CODE>?by=&pin=: a tiny page with Open Graph tags for chat previews, then on to the room.
// /i/cup/<CODE> is a cup's page, /i/cup/<CODE>.ics its calendar entry, /i/friend/<username> an invite to the app
// Everything comes from the URL; it never calls the backend (which may be asleep)

const SITE = 'Game Baithak';
const BRAND = 'Game Baithak Wide';
const FALLBACK_HOST = 'bluff-frontend.vercel.app';

// kind → [name, tagline], as in GAME_CATALOG (a test keeps them in step)
export const OG_GAMES: Record<string, [string, string]> = {
  barsaat: ['Barsaat', 'Dig or pile one square in secret. The monsoon decides who owns each valley'],
  hadd: ['Hadd', 'One piece each: claim, fortify or raid, all at once'],
  hawa: ['Hawa Ka Rukh', "Balloons can't steer. Pick the wind, win the villages"],
  jhoomar: ['Jhoomar', 'Snip a thread by your bead. What falls is yours'],
  khotasikka: ['Khota Sikka', 'Everyone forges one coin. One balance weighs them all'],
  bandar: ['Bandar Aaya!', 'Monkeys chase the nearest kid. Lure them onto your friends'],
  mirchi: ['Mirchi Maidan', 'Plant chillies, dig the field, carry the crop home'],
  raatbazaar: ['Raat Bazaar', 'Open stalls first: each pays its rate for every minute left'],
  hissa: ['Hissa', 'You cut, they choose, you keep the last piece'],
  imli: ['Imli Daana', 'Sow any pit on one shared ring. The last seed captures'],
  dhoop: ['Dhoop Chhaon', 'Build tall, shade rivals, sell before the tariff falls'],
  mela: ['Mela Maidan', 'Rival stalls may never touch. Grab the busy plots'],
  aaina: ['Aaina Mahal', 'Slide the mirrors, bend the light onto your murals'],
  khazana: ['Khazana Khoj', 'Everyone holds one secret tip. Read theirs, dig first'],
  nim: ['Nim', 'Piles of coins, your rules. Leave them no good move'],
  wythoff: ['Wythoff', 'Two piles: take from one, or the same from both'],
  fibnim: ['Fibonacci Nim', 'Take up to twice what they just took'],
  grundy: ['Grundy Split', 'Split a pile into two unequal piles. No split left, you lose'],
  staircase: ['Staircase Nim', 'Move coins down the stairs. Make the last move'],
  coinrow: ['Coins in a Row', 'Take from either end. Biggest total wins'],
  stonerow: ['Row of Piles', 'Take the first piles: up to twice the biggest take so far'],
  chomp: ['Chomp', 'Eat the chocolate bar. Whoever eats the poison loses'],
  domineering: ['Domineering', 'You lay dominoes down, they lay them across. Last to fit wins'],
  ludo: ['Ludo', 'Roll, race and knock gotis home'],
  sikka: ['Sikka Line', 'Drop coins, line them up before anyone else'],
  goti: ['Goti Kood', 'Jump, capture, crown your kings'],
  kanche: ['Kanche Jhatka', 'Drop a marble, tilt the tray, lock your colour'],
  bingo: ['Bingo', 'Fill your grid, call numbers, light up B-I-N-G-O'],
  nava: ['Navakankari', 'Make lines of three, take their gotis'],
  rasta: ['Rasta Rok', 'Race to the far side, slow rivals with walls'],
  ank: ['Ank Nishana', 'Same six numbers for all. Hit the target'],
  tapu: ['Tapu', 'Step, sink a tile, be the last one who can move'],
  snakes: ['Saanp Seedhi', 'Climb the ladders, dodge the snakes'],
  rmcs: ['Raja Mantri Chor Sipahi', 'Find the Chor before he gets away'],
  spikes: ['Spike Attack', 'Dodge the spikes, keep your 3 lives'],
  sprint: ['Sadak Sprint', 'Three lanes, one finish line. Dodge and race'],
  fruit: ['Fruit Slice Duel', 'Fastest sword takes the fruit. Never cut the magnet!'],
  darts: ['Darts', 'Count down from 301, land exactly on zero'],
  colorwar: ['Colour Wars', 'Grow dots, burst and take over the board'],
  dots: ['Dots and Boxes', 'Draw lines, close boxes, steal the board'],
  carrom: ['Carrom', 'Flick the striker, pocket your coins, cover the queen'],
  seabattle: ['Sea Battle', 'Hide your fleet, hunt everyone else’s'],
  bomb: ['Bomb Pass', 'Solve it fast, pass the bomb before it blows'],
  gomoku: ['Five in a Row', 'Line up five stones before anyone else'],
  uttt: ['Ultimate Tic-Tac-Toe', 'Nine boards in one. Every move sends your rival'],
  wordhunt: ['Word Grid Hunt', 'Trace words in the letter grid, all at once'],
  chess: ['Chess', 'Nine variants, real clocks, ratings from 800'],
  bluff: ['Bluff', 'Lie with a straight face, catch the liars'],
  crazy7: ['Crazy 7', 'Match suit or number, 7s make them pick'],
  rang: ['Rang', 'Colour cards, wilds and +4s'],
};

export interface InviteParams {
  kind: string | null;
  code: string | null;
  pin: string | null;
  by: string | null;
  /** the sharer's username, for the reward for bringing a friend */
  user: string | null;
}

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"'`]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' })[c]!);

/** the inviter's first name: tags and symbols stripped, one word, at most 20 characters */
export function cleanName(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw
    .slice(0, 200)
    .replace(/<[^>]*>?/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N} .'-]/gu, ' ')
    .trim();
  const first = [...(text.split(/\s+/)[0] ?? '')].slice(0, 20).join('').replace(/^[.'-]+|[.'-]+$/g, '');
  return first || null;
}

/** kind, code, pin and name from /i/<kind>/<CODE>?by=&pin= (or the rewrite's ?kind=&code=) */
export function parseInvite(url: string): InviteParams {
  const u = new URL(url, 'https://x.invalid');
  const parts = u.pathname.split('/').filter(Boolean);
  const fromPath = parts[0] === 'i' ? parts.slice(1) : [];
  const kindRaw = (u.searchParams.get('kind') ?? fromPath[0] ?? '').toLowerCase();
  const codeRaw = (u.searchParams.get('code') ?? fromPath[1] ?? '').toUpperCase();
  const pinRaw = u.searchParams.get('pin') ?? '';
  return {
    kind: /^[a-z0-9]{2,12}$/.test(kindRaw) ? kindRaw : null,
    code: /^[A-Z]{4}$/.test(codeRaw) ? codeRaw : null,
    pin: /^[0-9]{4}$/.test(pinRaw) ? pinRaw : null,
    by: cleanName(u.searchParams.get('by')),
    user: cleanUser(u.searchParams.get('u')),
  };
}

/** where the player lands: the app's own ?room= link */
export function roomPath(p: InviteParams): string {
  if (!p.code) return '/';
  // with a username, the name goes along too ("Ravi invited you")
  const from = p.user ? `&${new URLSearchParams({ ...(p.by ? { by: p.by } : {}), u: p.user }).toString()}` : '';
  return `/?room=${p.code}${p.pin ? `&pin=${p.pin}` : ''}${from}`;
}

/** the preview page for an invite; origin like https://bluff-frontend.vercel.app */
export function renderInvite(p: InviteParams, origin: string): string {
  const game = p.kind ? OG_GAMES[p.kind] : undefined;
  const gameName = game?.[0] ?? null;
  const play = gameName ? `play ${gameName}` : 'play';
  const title = p.by ? `${p.by} invited you to ${play} · ${SITE}` : `You're invited to ${play} · ${SITE}`;
  const lines = [game?.[1], p.code ? `Room ${p.code}.` : null, 'Tap to join. Free, no download.'].filter(Boolean);
  const description = lines.map((l) => (l!.endsWith('.') || l!.endsWith('!') ? l : `${l}.`)).join(' ');
  const image = `${origin}/og/${game ? p.kind : 'default'}.jpg`;
  const url = p.code ? `${origin}/i/${game ? p.kind : 'game'}/${p.code}` : `${origin}/`;
  return renderPage({ title, description, image, url, go: roomPath(p), opening: gameName ?? SITE }, gameName ?? SITE);
}

/** the page itself: tags for chat apps, then on to the app (go.js, or the meta refresh without scripts) */
function renderPage({ title, description, image, url, go, opening }: LinkCard, alt: string): string {
  const e = escapeHtml;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${e(BRAND)}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:image" content="${e(image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${e(alt)}">
<meta property="og:url" content="${e(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${e(go)}">
<meta name="go" content="${e(go)}">
<script src="/go.js"></script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#120c2c;color:#fff;font:16px system-ui,sans-serif}a{color:#ffd166}</style>
</head>
<body>
<p><a href="${e(go)}">Opening ${e(opening)}…</a></p>
</body>
</html>
`;
}

// ---------- cup links, "bring a friend" links and the calendar file (this part is the same in both apps) ----------

/** what a chat app shows for a link, and where people go next */
export interface LinkCard {
  title: string;
  description: string;
  image: string;
  url: string;
  go: string;
  /** "Opening Diwali Cup…" while the app loads */
  opening: string;
}

/** 1st prizes a cup can give, each with its own picture /og/cup-<coins>.jpg (a test keeps them in step with CUP_PRIZE_FIRST) */
export const CUP_TOPS: readonly number[] = [17_000, 20_000, 24_000, 30_000, 39_000, 50_000, 63_000, 78_000, 95_000, 115_000, 140_000, 170_000, 205_000, 250_000];

/** entries a host picks with one tap, each with its own picture /og/cup-entry-<coins>.jpg; any other gets /og/cup-entry.jpg, which names no amount */
export const CUP_ENTRIES: readonly number[] = [100, 500, 1_000, 5_000];

/** the smallest and the biggest entry a cup can have, and the most people who pay it (a test keeps them in step with CUPS and COIN_RULES_MAX) */
export const ENTRY_LIMITS = { min: 10, max: 1_000_000, people: 16 } as const;

const coins = (n: number): string => n.toLocaleString('en-IN');

/** /i/<kind>/<code>, or the rewrite's ?kind=&code= */
const partsOf = (u: URL): [string, string] => {
  const [i, kind, code] = u.pathname.split('/').filter(Boolean);
  return i === 'i' ? [kind ?? '', code ?? ''] : [u.searchParams.get('kind') ?? '', u.searchParams.get('code') ?? ''];
};

/** a cup's name from the link: letters, numbers and a few signs, at most 32 */
export const cleanCupName = (raw: string | null | undefined): string | null =>
  [...(raw ?? '').slice(0, 200).replace(/<[^>]*>?/g, ' ').replace(/[^\p{L}\p{M}\p{N} &'!-]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 32).join('').trim() || null;

/** a username as accounts have them, else null */
export const cleanUser = (raw: string | null | undefined): string | null => (raw && /^[a-z0-9_]{3,20}$/.test(raw) ? raw : null);

/** a whole number of coins within these limits, else null */
const amountOf = (raw: string | null, min: number, max: number): number | null => (raw && /^\d{1,9}$/.test(raw) && Number(raw) >= min && Number(raw) <= max ? Number(raw) : null);

/** a cup's card: who invites, its name, game, entry and the most 1st place can win. All of it comes from the link, so a sleeping server never matters */
function cupCard(u: URL, code: string, origin: string, gameName: (kind: string) => string | null): LinkCard {
  const by = cleanName(u.searchParams.get('by'));
  const user = cleanUser(u.searchParams.get('u'));
  const name = cleanCupName(u.searchParams.get('n'));
  const kind = (u.searchParams.get('g') ?? '').toLowerCase();
  const game = gameName(kind);
  const entry = amountOf(u.searchParams.get('e'), ENTRY_LIMITS.min, ENTRY_LIMITS.max);
  // the entries go to the winners too, so with one the top can be any amount
  const prize = u.searchParams.get('p');
  const top = entry ? amountOf(prize, entry, CUP_TOPS[CUP_TOPS.length - 1] + entry * ENTRY_LIMITS.people) : (CUP_TOPS.find((t) => String(t) === prize) ?? null);
  // the cup's own facts go on to the app and stay in og:url (some apps read the page again from there)
  const facts = new URLSearchParams();
  if (name) facts.set('n', name);
  if (game) facts.set('g', kind);
  if (top) facts.set('p', String(top));
  if (entry) facts.set('e', String(entry));
  const go = new URLSearchParams({ cup: code });
  if (by) go.set('by', by);
  if (user) go.set('u', user);
  facts.forEach((v, k) => go.set(k, v));
  const what = name ?? 'a cup';
  const win = top ? `Win up to ${coins(top)} coins${game ? ` at ${game}` : ''}.` : game ? `A ${game} cup with friends.` : 'A cup with friends.';
  const query = facts.toString();
  return {
    title: `🏆 ${by ? `${by} invited you to ${what}` : `You're invited to ${what}`} · Game Baithak`,
    description: `${win} ${entry ? `Entry ${coins(entry)} coins` : 'Free entry'}. Tap to join, no download. Code ${code}.`,
    image: `${origin}/og/${entry ? `cup-entry${CUP_ENTRIES.includes(entry) ? `-${entry}` : ''}` : top ? `cup-${top}` : 'cup'}.jpg`,
    url: `${origin}/i/cup/${code}${query ? `?${query}` : ''}`,
    go: `/?${go.toString()}`,
    opening: name ?? 'the cup',
  };
}

/** /i/friend/ravi_07?by=Ravi: play with me, and both of us get a reward */
function friendCard(u: URL, user: string, origin: string): LinkCard {
  const by = cleanName(u.searchParams.get('by'));
  return {
    title: `${by ? `${by} wants to play with you` : 'Come and play with me'} · Game Baithak`,
    description: 'Ludo, Carrom, Chess, Bluff and many more games with friends. 1,000 coins after your first full game. Free, no download.',
    image: `${origin}/og/default.jpg`,
    url: `${origin}/i/friend/${user}`,
    go: `/?${new URLSearchParams({ u: user, ...(by ? { by } : {}) }).toString()}`,
    opening: 'Game Baithak',
  };
}

/** the card of a cup or friend link; null for a room link */
export function cardOf(u: URL, origin: string, gameName: (kind: string) => string | null): LinkCard | null {
  const [kind, code] = partsOf(u);
  if (kind === 'cup' && /^[a-z]{5}$/i.test(code)) return cupCard(u, code.toUpperCase(), origin, gameName);
  const user = kind === 'friend' ? cleanUser(code.toLowerCase()) : null;
  return user ? friendCard(u, user, origin) : null;
}

const DAY_MS = 86_400_000;

/** /i/cup/CODE.ics?n=&at=&end=: the cup as a calendar entry with a reminder 15 minutes before (null: not such a link, or odd times) */
export function icsOf(u: URL, origin: string): string | null {
  const [kind, file] = partsOf(u);
  const code = kind === 'cup' ? /^([a-z]{5})\.ics$/i.exec(file)?.[1].toUpperCase() : undefined;
  const at = Number(u.searchParams.get('at'));
  const end = Number(u.searchParams.get('end'));
  if (!code || !Number.isSafeInteger(at) || !Number.isSafeInteger(end) || at < DAY_MS || at > 4e12 || end <= at || end - at > 2 * DAY_MS) return null;
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
  const link = `${origin}/i/cup/${code}`;
  // a calendar line holds 75 bytes; the rest goes on the next one after a space
  const fold = (line: string) => {
    const rows = [''];
    for (const ch of line) {
      if (new TextEncoder().encode(rows[rows.length - 1] + ch).length > 74) rows.push(' ');
      rows[rows.length - 1] += ch;
    }
    return rows.join('\r\n');
  };
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Game Baithak//Cups//EN',
      'BEGIN:VEVENT',
      `UID:cup-${code}-${at}@gamebaithak`,
      `DTSTAMP:${stamp(at)}`,
      `DTSTART:${stamp(at)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${text(`🏆 ${cleanCupName(u.searchParams.get('n')) ?? 'Cup'} · Game Baithak`)}`,
      `DESCRIPTION:${text(`Open the cup: ${link}`)}`,
      `URL:${link}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:The cup starts soon',
      'TRIGGER:-PT15M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}

// ---------- end of the part both apps share ----------

/** https://host of this request, falling back to the production host */
export function originOf(headers: Record<string, string | string[] | undefined>): string {
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.split(',')[0]?.trim() ?? '';
  const host = pick(headers['x-forwarded-host']) || pick(headers.host);
  const proto = pick(headers['x-forwarded-proto']) === 'http' ? 'http' : 'https';
  return /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host) ? `${proto}://${host.toLowerCase()}` : `https://${FALLBACK_HOST}`;
}

interface Req {
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface Res {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: string): unknown;
}

export default function handler(req: Req, res: Res): void {
  const url = new URL(req.url ?? '/', 'https://x.invalid');
  const origin = originOf(req.headers);
  res.statusCode = 200;
  const ics = icsOf(url, origin);
  if (ics) {
    // inline: iPhones show the entry with an Add button
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="game-baithak-cup.ics"');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(ics);
    return;
  }
  const card = cardOf(url, origin, (kind) => (Object.hasOwn(OG_GAMES, kind) ? OG_GAMES[kind][0] : null));
  const html = card ? renderPage(card, card.title) : renderInvite(parseInvite(req.url ?? '/'), origin);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400');
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(html);
}
