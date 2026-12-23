// Admin Switches tab: the editable copy of the remote switches and the patch it saves
import { addCoinsDiff, coinDraftOf, type CoinDraft } from '../coins/adminPrices';
import { BLOCKED_WORD_LEN, BLOCKED_WORDS_MAX, GAME_CATALOG, gameInfo, type AppBanner, type AppSettings, type BannerKind, type GameConfig, type GameKind, type GameSwitch, type SettingsPatch } from '../types';

/** banner end: keep the saved one, never (0), or hours from the save */
export type Expiry = 'keep' | number;

export interface Draft {
  games: Record<GameKind, GameSwitch>;
  banner: { on: boolean; text: string; textHi: string; kind: BannerKind; expiry: Expiry; until?: number };
  maintenance: { on: boolean; text: string; textHi: string };
  chat: AppSettings['chat'];
  /** blocked words as typed: one per line or comma separated */
  blockedWords: string;
  /** coin prices as typed; null: an older server without them */
  coins: CoinDraft | null;
}

/** the chat switches in the order shown, with their names for the save list */
export const CHAT_SWITCHES: [keyof AppSettings['chat'], string][] = [
  ['room', 'Room chat'],
  ['quick', 'Quick chat'],
  ['dm', 'Private messages'],
  ['voice', 'Live voice'],
  ['cupVoice', 'Voice in cups'],
];

/** the blocked words list from the box: trimmed, lower case, no empties or duplicates (the server checks again) */
export function parseBlocked(text: string): string[] {
  const out: string[] = [];
  for (const w of text.split(/[\n,]/)) {
    const word = w.trim().toLowerCase();
    if (word && !out.includes(word)) out.push(word);
  }
  return out;
}

/** a problem with the typed list, or null when it can be saved */
export function blockedProblem(words: string[]): string | null {
  if (words.length > BLOCKED_WORDS_MAX) return `Up to ${BLOCKED_WORDS_MAX} blocked words`;
  if (words.some((w) => [...w].length < 2 || [...w].length > BLOCKED_WORD_LEN)) return `Each blocked word is 2 to ${BLOCKED_WORD_LEN} characters`;
  return null;
}

export const EXPIRY_HOURS: [number, string][] = [
  [0, 'Never'],
  [1, '1 hour'],
  [6, '6 hours'],
  [24, '1 day'],
  [72, '3 days'],
  [168, '7 days'],
];

/** the draft as saved on the server */
export function draftOf(s: AppSettings): Draft {
  const games = {} as Record<GameKind, GameSwitch>;
  for (const g of GAME_CATALOG) {
    const sw = s.games?.[g.kind];
    games[g.kind] = { enabled: sw?.enabled !== false, hidden: !!sw?.hidden, isNew: sw?.isNew ?? null, defaults: sw?.defaults ? { ...sw.defaults } : {} };
  }
  const b = s.banner;
  return {
    games,
    banner: { on: !!b, text: b?.text ?? '', textHi: b?.textHi ?? '', kind: b?.kind ?? 'info', expiry: b?.until ? 'keep' : 0, until: b?.until },
    maintenance: { on: !!s.maintenance?.on, text: s.maintenance?.text ?? '', textHi: s.maintenance?.textHi ?? '' },
    // older servers have no chat switches: all on
    chat: { room: s.chat?.room !== false, quick: s.chat?.quick !== false, dm: s.chat?.dm !== false, voice: s.chat?.voice !== false, cupVoice: s.chat?.cupVoice !== false },
    blockedWords: (s.blockedWords ?? []).join('\n'),
    coins: coinDraftOf(s),
  };
}

const sameOpts = (a: GameConfig['opts'], b: GameConfig['opts']) => {
  const ka = Object.keys(a ?? {}).sort();
  const kb = Object.keys(b ?? {}).sort();
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && a![k] === b![k]);
};

/** the banner the draft would save (null: none) */
function bannerOf(d: Draft['banner'], now: number): AppBanner | null {
  const text = d.text.trim();
  if (!d.on || !text) return null;
  const until = d.expiry === 'keep' ? d.until : d.expiry > 0 ? now + d.expiry * 3_600_000 : undefined;
  return { text, ...(d.textHi.trim() && { textHi: d.textHi.trim() }), kind: d.kind, ...(until && { until }) };
}

const sameBanner = (a: AppBanner | null, b: AppBanner | null) =>
  a === b || (!!a && !!b && a.text === b.text && (a.textHi ?? '') === (b.textHi ?? '') && a.kind === b.kind && (a.until ?? 0) === (b.until ?? 0));

const onOff = (on: boolean) => (on ? 'on' : 'off');

/** what changed between the saved settings and the draft: the PUT body and one line per change */
export function diff(saved: AppSettings, draft: Draft, now = Date.now()): { patch: SettingsPatch; lines: string[] } {
  const base = draftOf(saved);
  const patch: SettingsPatch = {};
  const lines: string[] = [];
  const games: NonNullable<SettingsPatch['games']> = {};
  for (const g of GAME_CATALOG) {
    const a = base.games[g.kind];
    const b = draft.games[g.kind];
    const part: Partial<GameSwitch> = {};
    const name = gameInfo(g.kind).name;
    if (a.enabled !== b.enabled) {
      part.enabled = b.enabled;
      lines.push(`${name}: ${b.enabled ? 'switched on' : 'switched off'}`);
    }
    if (a.hidden !== b.hidden) {
      part.hidden = b.hidden;
      lines.push(`${name}: ${b.hidden ? 'hidden from Home' : 'shown on Home'}`);
    }
    if ((a.isNew ?? null) !== (b.isNew ?? null)) {
      part.isNew = b.isNew ?? null;
      lines.push(`${name}: NEW ${b.isNew === null || b.isNew === undefined ? 'as the catalog says' : onOff(b.isNew)}`);
    }
    if (!sameOpts(a.defaults, b.defaults)) {
      part.defaults = { ...(b.defaults ?? {}) };
      const n = Object.keys(b.defaults ?? {}).length;
      lines.push(`${name}: ${n === 0 ? 'option defaults cleared' : `${n} option default${n === 1 ? '' : 's'}`}`);
    }
    if (Object.keys(part).length > 0) games[g.kind] = part;
  }
  if (Object.keys(games).length > 0) patch.games = games;

  const before = saved.banner ?? null;
  const after = bannerOf(draft.banner, now);
  if (!sameBanner(before, after)) {
    patch.banner = after;
    lines.push(after ? (before ? 'Banner changed' : 'Banner added') : 'Banner removed');
  }

  const m = draft.maintenance;
  const sm = saved.maintenance ?? { on: false };
  if (m.on !== !!sm.on || m.text.trim() !== (sm.text ?? '') || m.textHi.trim() !== (sm.textHi ?? '')) {
    patch.maintenance = { on: m.on, ...(m.text.trim() && { text: m.text.trim() }), ...(m.textHi.trim() && { textHi: m.textHi.trim() }) };
    lines.push(m.on !== !!sm.on ? `Maintenance ${onOff(m.on)}` : 'Maintenance text changed');
  }

  const chat: NonNullable<SettingsPatch['chat']> = {};
  for (const [k, name] of CHAT_SWITCHES) {
    if (draft.chat[k] === base.chat[k]) continue;
    // voice is optional in AppChat: missing means on
    const on = draft.chat[k] !== false;
    chat[k] = on;
    lines.push(`${name} ${onOff(on)}`);
  }
  if (Object.keys(chat).length > 0) patch.chat = chat;

  addCoinsDiff(saved, draft.coins, patch, lines);

  // the whole list is sent, only when a word was added or removed
  const had = parseBlocked(base.blockedWords);
  const list = parseBlocked(draft.blockedWords);
  const added = list.filter((w) => !had.includes(w)).length;
  const removed = had.filter((w) => !list.includes(w)).length;
  if (added > 0 || removed > 0) {
    patch.blockedWords = list;
    lines.push(`Blocked words: +${added} −${removed}`);
  }
  return { patch, lines };
}
