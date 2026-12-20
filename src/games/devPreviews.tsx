// Dev only (?homePreview=guest|busy, ?lobbyPreview=ludo (&busy=1 signed in with unread messages), &host=0 a player who isn't the host, &watch=1 a watcher, &pairs=1 Pair up on with 2 more people, &n=2..10 seated in all, &swap=out|in my ask to swap sides or one to me): Home and the lobby on fake data, no server
import { useMemo, useState } from 'react';
import { Home } from '../components/Home';
import { Lobby } from '../components/Lobby';
import { devSeedUnread } from '../lib/dm';
import { devSeedFriends } from '../lib/onlineFriends';
import { seatLimitOf, type FriendView, type GameConfig, type GameKind, type PublicPlayer, type PublicUser, type RoomView } from '../types';
import type { Auth } from '../useAuth';
import type { Actions } from '../useBluff';

const noop = async () => null;
const fakeAuth = (over: Record<string, unknown> = {}): Auth =>
  new Proxy({ user: null, token: null, checking: false, accountsOn: false, guestsAllowed: true, pushInvites: false, bonus: 0, friendRequests: 0, gifts: [], ...over } as Record<string, unknown>, {
    get: (t, k: string) => (k in t ? t[k] : noop),
  }) as unknown as Auth;

// a signed-in player for the Home dock (every stat reads 0)
const fakeUser = (): PublicUser =>
  ({
    id: 'u-dev', username: 'meera', displayName: 'Meera', avatar: 'meera.candy', cardBack: null, tableTheme: null, role: 'user', coins: 1250,
    stats: new Proxy({}, { get: () => 0 }), createdAt: new Date().toISOString(), giftLeft: 0, tutorials: [], rank: null, loginStreak: 3, spunToday: true,
  }) as unknown as PublicUser;

const player = (id: string, name: string, bot: boolean): PublicPlayer =>
  ({ id, name, avatar: null, back: 'classic', table: 'classic', cardCount: 0, handValue: null, connected: true, place: null, registered: false, coins: null, username: null, level: 3, bot, ready: true, saza: null }) as PublicPlayer;

/** the top bar's worst case: a signed-in player with 12.5K coins, 3 friends online, unread messages (friends' and support) and 2 friend requests */
function busyAuth(): Auth {
  const friend = (id: string, online: boolean) => ({ id, username: id, displayName: id, avatar: null, level: 4, online, lastSeen: null }) as unknown as FriendView;
  devSeedFriends('dev', [friend('asha', true), friend('ravi', true), friend('priya', true), friend('dev', false)]);
  devSeedUnread('dev', { total: 3, byFriend: { asha: 2 }, bySupport: { admin1: 1 } });
  return fakeAuth({ user: { ...fakeUser(), coins: 12_500 }, token: 'dev', accountsOn: true, friendRequests: 2 });
}

// ?homePreview=guest: the dock a guest sees (🔒 items); =busy: the top bar's worst case (12.5K coins, 3 friends online, unread
// messages from friends and support, 2 friend requests); anything else: signed in
export function HomePreview() {
  const actions = useMemo(() => new Proxy({} as Actions, { get: () => noop }), []);
  const mode = new URLSearchParams(location.search).get('homePreview');
  const guest = mode === 'guest';
  const auth = useMemo(() => {
    if (guest) return fakeAuth({ accountsOn: true });
    return mode === 'busy' ? busyAuth() : fakeAuth({ user: fakeUser(), accountsOn: true });
  }, [guest, mode]);
  return <Home status="online" connectionId="dev" actions={actions} auth={auth} onOpenAdmin={() => undefined} pendingWatch={null} onCups={() => console.info('open cups')} />;
}

export function LobbyPreview() {
  const q = new URLSearchParams(location.search);
  const kind = (q.get('lobbyPreview') || 'ludo') as GameKind;
  // &watch=1: I watch; &host=0: I play but Asha is the host
  const watch = q.get('watch') === '1';
  const host = !watch && q.get('host') !== '0';
  const pairs = q.get('pairs') === '1';
  const [config, setConfig] = useState<GameConfig>(
    () => ({ game: kind, opts: {}, stake: 0, decks: 1, bluffRule: 'all', peeks: 0, shields: 0, bets: false, teams: false, pairs, handSize: 7, maxPicks: 1, stack7: false, voice: true, turnTimer: false, turnSec: 30, botLevel: 'normal', kismat: false, seedhi: false }) as unknown as GameConfig,
  );
  const base = [...(watch ? [] : [player('me', 'You', false)]), ...(host ? [] : [player('h1', 'Asha', false)]), player('b1', 'Priya', true), player('b2', 'Raju', true), ...(pairs ? [player('p1', 'Ravi', false), { ...player('p2', 'Neha', false), ready: false }] : [])];
  // &n=6: that many seated (more people and bots after the usual ones), to check 6–8 seat tables
  const n = Number(q.get('n')) || 0;
  const more = ['Ravi', 'Neha', 'Kabir', 'Meena', 'Zoya', 'Arjun', 'Isha', 'Dev'].filter((nm) => !base.some((p) => p.name === nm));
  const players = n > base.length ? [...base, ...more.slice(0, n - base.length).map((nm, i) => player(`x${i}`, nm, i % 2 === 1))] : base;
  // Pair up: sides of 2 in seat order, as many as the server makes (at most 5)
  const sideCount = Math.min(seatLimitOf(kind, { pairs: true }), Math.max(2, Math.ceil(players.length / 2)));
  const sides = config.pairs ? Array.from({ length: sideCount }, (_, i) => players.slice(i * 2, i * 2 + 2).map((p) => p.id)) : null;
  const swap = q.get('swap');
  const swapAsks = swap === 'out' ? [{ fromId: 'me', toId: 'b2' }] : swap === 'in' ? [{ fromId: 'p1', toId: 'me' }] : [];
  const view = {
    code: 'DEVX', meId: 'me', hostId: host ? 'me' : 'h1', phase: 'lobby', config, sides,
    players,
    watchers: watch ? [player('me', 'You', false)] : [], turnId: null, watchRequests: [], swapAsks, slots: null, teams: null, leftPlayers: [], winnerIds: [], loserIds: [],
  } as unknown as RoomView;
  const actions = useMemo(
    () => new Proxy({} as Actions, { get: (_t, k) => (k === 'setConfig' ? async (c: GameConfig) => (setConfig(c), null) : k === 'toast' ? console.info : noop) }),
    [],
  );
  // &busy=1: signed in with the busy corner (unread messages, friend requests) to check the room's top bar
  const auth = useMemo(() => (q.get('busy') === '1' ? busyAuth() : fakeAuth()), []);
  return <Lobby view={view} actions={actions} auth={auth} />;
}
