// Vercel Function at /i/<kind>/<CODE>?by=&pin=: a tiny page with Open Graph tags for chat previews, then on to the room
// Everything comes from the URL; it never calls the backend (which may be asleep)

const SITE = 'Game Baithak';
const BRAND = 'Game Baithak Wide';
const FALLBACK_HOST = 'bluff-frontend.vercel.app';

// kind → [name, tagline], as in GAME_CATALOG (a test keeps them in step)
export const OG_GAMES: Record<string, [string, string]> = {
  ludo: ['Ludo', 'Roll, race and knock gotis home'],
  snakes: ['Saanp Seedhi', 'Climb the ladders, dodge the snakes'],
  rmcs: ['Raja Mantri Chor Sipahi', 'Find the Chor before he gets away'],
  spikes: ['Spike Attack', 'Dodge the spikes, keep your 3 lives'],
  fruit: ['Fruit Slice Duel', 'Fastest sword takes the fruit. Never cut the magnet!'],
  darts: ['Darts', 'Count down from 301, land exactly on zero'],
  colorwar: ['Colour Wars', 'Grow dots, burst and take over the board'],
  dots: ['Dots and Boxes', 'Draw lines, close boxes, steal the board'],
  chess: ['Chess', 'Nine variants, real clocks, ratings from 800'],
  carrom: ['Carrom', 'Flick the striker, pocket your coins, cover the queen'],
  seabattle: ['Sea Battle', 'Hide your fleet, hunt everyone else’s'],
  bomb: ['Bomb Pass', 'Solve it fast, pass the bomb before it blows'],
  gomoku: ['Five in a Row', 'Line up five stones before anyone else'],
  uttt: ['Ultimate Tic-Tac-Toe', 'Nine boards in one. Every move sends your rival'],
  wordhunt: ['Word Grid Hunt', 'Trace words in the letter grid, all at once'],
  bluff: ['Bluff', 'Lie with a straight face, catch the liars'],
  crazy7: ['Crazy 7', 'Match suit or number, 7s make them pick'],
  rang: ['Rang', 'Colour cards, wilds and +4s'],
};

export interface InviteParams {
  kind: string | null;
  code: string | null;
  pin: string | null;
  by: string | null;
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
  };
}

/** where the player lands: the app's own ?room= link */
export function roomPath(p: InviteParams): string {
  if (!p.code) return '/';
  return `/?room=${p.code}${p.pin ? `&pin=${p.pin}` : ''}`;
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
  const go = roomPath(p);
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
<meta property="og:image:alt" content="${e(gameName ?? SITE)}">
<meta property="og:url" content="${e(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${e(go)}">
<meta name="go" content="${e(go)}">
<script src="/go.js"></script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#120c2c;color:#fff;font:16px system-ui,sans-serif}a{color:#ffd166}</style>
</head>
<body>
<p><a href="${e(go)}">Opening ${e(gameName ?? SITE)}…</a></p>
</body>
</html>
`;
}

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
  const html = renderInvite(parseInvite(req.url ?? '/'), originOf(req.headers));
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400');
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(html);
}
