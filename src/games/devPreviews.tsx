// Dev only (?homePreview, ?lobbyPreview=ludo, &host=0 a player who isn't the host, &watch=1 a watcher): Home and the lobby on fake data, no server
import { useMemo, useState } from 'react';
import { Home } from '../components/Home';
import { Lobby } from '../components/Lobby';
import type { GameConfig, GameKind, PublicPlayer, PublicUser, RoomView } from '../types';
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

// ?homePreview=guest: the dock a guest sees (🔒 items); anything else: signed in
export function HomePreview() {
  const actions = useMemo(() => new Proxy({} as Actions, { get: () => noop }), []);
  const guest = new URLSearchParams(location.search).get('homePreview') === 'guest';
  const auth = useMemo(() => (guest ? fakeAuth({ accountsOn: true }) : fakeAuth({ user: fakeUser(), accountsOn: true })), [guest]);
  return <Home status="online" connectionId="dev" actions={actions} auth={auth} onOpenAdmin={() => undefined} pendingWatch={null} onCups={() => console.info('open cups')} />;
}

export function LobbyPreview() {
  const q = new URLSearchParams(location.search);
  const kind = (q.get('lobbyPreview') || 'ludo') as GameKind;
  // &watch=1: I watch; &host=0: I play but Asha is the host
  const watch = q.get('watch') === '1';
  const host = !watch && q.get('host') !== '0';
  const [config, setConfig] = useState<GameConfig>(
    () => ({ game: kind, opts: {}, stake: 0, decks: 1, bluffRule: 'all', peeks: 0, shields: 0, bets: false, teams: false, handSize: 7, maxPicks: 1, stack7: false, voice: true, turnTimer: false, turnSec: 30, botLevel: 'normal', kismat: false, seedhi: false }) as unknown as GameConfig,
  );
  const view = {
    code: 'DEVX', meId: 'me', hostId: host ? 'me' : 'h1', phase: 'lobby', config,
    players: [...(watch ? [] : [player('me', 'You', false)]), ...(host ? [] : [player('h1', 'Asha', false)]), player('b1', 'Priya', true), player('b2', 'Raju', true)],
    watchers: watch ? [player('me', 'You', false)] : [], turnId: null, watchRequests: [], swapAsks: [], slots: null, teams: null, leftPlayers: [], winnerIds: [], loserIds: [],
  } as unknown as RoomView;
  const actions = useMemo(
    () => new Proxy({} as Actions, { get: (_t, k) => (k === 'setConfig' ? async (c: GameConfig) => (setConfig(c), null) : k === 'toast' ? console.info : noop) }),
    [],
  );
  return <Lobby view={view} actions={actions} auth={fakeAuth()} />;
}
