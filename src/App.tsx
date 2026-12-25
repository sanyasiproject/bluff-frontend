import { PinPrompt, RoomCtx, VoteBanner } from './components/RoomVote';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LostGameCard, ReconnectOverlay, SeatHeld } from './components/ConnOverlay';
import { Flyers } from './components/Flyers';
import { FriendOnline } from './components/FriendOnline';
import { FunLayer } from './fun/FunLayer';
import { Home } from './components/Home';
import { Lobby } from './components/Lobby';
import { BonusPopup, InvitePopup } from './components/Popups';
import { GiftPopup } from './components/GiftPopup';
import { RescueCard } from './coins/Rescue';
import { Reactions } from './components/Reactions';
import { ShopFx } from './components/ShopFx';
import { RotateGate } from './components/RotateGate';
import { LiveVoiceSync } from './components/LiveVoice';
import { useFriendSpinNews } from './bring/BringStrip';
import { CupVoiceSync } from './cups/voice/follow';
import { JoinAsks } from './components/JoinAsks';
import { Splash } from './components/Splash';
import { Toasts } from './components/Toasts';
import { clearInvite } from './lib/invite';
import { retryImport } from './lib/lazyRetry';
import { useLook } from './lib/look';
import { autoPush } from './lib/push';
import { loadName, loadTabSession } from './lib/storage';
import { getSettings, startSettings } from './lib/settings';
import { loadGame } from './offline/store';
import { useAuth } from './useAuth';
import { useBluff } from './useBluff';
import { useLandscape } from './lib/useLandscape';
import { PluggedTable } from './games/registry';
import { countPlayed, markPlayed } from './games/lastPlayed';
import { useSendLudoLook } from './games/ludo/looks';
import { useSendGameLooks } from './lib/gameLooks';
import { LooksUnlockedPopup } from './components/LooksUnlocked';
import { isPlugged, levelOf } from './types';
import { CupAlerts } from './cups/CupAlerts';
import { CupMatchLobby } from './cups/CupMatchLobby';
import { useLiveCups } from './cups/kit';
import { closeCups, openCups, useCupNav } from './cups/nav';
import { amSeated, seatView } from './lib/seatShare';
import { SharedSeatTag } from './components/SharedSeats';
import { AdminWatchBar } from './components/AdminWatch';

// screens Home doesn't need are downloaded when first opened (Home prefetches the likely ones when idle)
const AdminPanel = lazy(retryImport(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))));
const CupsScreen = lazy(retryImport(() => import('./cups/CupsScreen').then((m) => ({ default: m.CupsScreen }))));
const CupLanding = lazy(retryImport(() => import('./cups/CupLanding').then((m) => ({ default: m.CupLanding }))));
const loadCrazy7 = retryImport(() => import('./components/Crazy7Table'));
const loadRang = retryImport(() => import('./components/RangTable'));
const loadBluff = retryImport(() => import('./components/Table'));
const Crazy7Table = lazy(() => loadCrazy7().then((m) => ({ default: m.Crazy7Table })));
const RangTable = lazy(() => loadRang().then((m) => ({ default: m.RangTable })));
const Table = lazy(() => loadBluff().then((m) => ({ default: m.Table })));
// offline pass-and-play: its own chunk, precached by the service worker
const OfflineApp = lazy(retryImport(() => import('./offline/OfflineApp').then((m) => ({ default: m.OfflineApp }))));

/** moves the table already shows; in a landscape game they go to the info panel's log, not a pop-up */
const QUIET_IN_GAME = ['play', 'pass', 'round', 'room', 'chat', 'bluff'];

/** the longest the intro waits for the seat in a room to come back; then Home shows, with Rejoin */
const SEAT_WAIT_MS = 15_000;

export default function App() {
  const { status, connectionId, roomKey, view, notes, reactions, bubbles, flyers, invites, replaced, pendingWatch, nudged, rejoining, lostGame, pinAsk, actions } = useBluff();
  const auth = useAuth();
  const land = useLandscape();
  // the table theme and card back this player picked
  useLook(auth);
  // my Ludo gotis, dice and board, and my looks for every other game, go to the room so everyone sees them
  const myLevel = auth.user ? levelOf(auth.user.stats) : 1;
  useSendLudoLook(view ? roomKey : null, myLevel, actions.ludoLook);
  useSendGameLooks(view ? roomKey : null, myLevel, actions.gameLooks);
  const [adminOpen, setAdminOpen] = useState(false);
  // offline on one phone; a saved offline game opens again on start (unless this tab was in an online room)
  const [offline, setOffline] = useState(() => loadGame() !== null && loadTabSession() === null);
  // the intro stays until the server first answers and a saved login is checked, and at least a moment
  const [booted, setBooted] = useState(false);
  const [introShown, setIntroShown] = useState(false);
  const inRoom = view !== null;
  const { refresh } = auth;
  const settled = view?.coinResults != null;
  // cups live outside rooms: their screens show whenever no room is open (logged-in players only)
  const cups = useLiveCups(auth, actions);
  const cupNav = useCupNav();
  useFriendSpinNews(auth);
  const cupsOpen = cupNav.open && auth.user !== null;
  // a cup link opened without an account: the cup itself first, the account after Join
  const cupLink = cupNav.open && cupNav.fromLink && !cupNav.hold && auth.user === null && !auth.checking;

  // remote switches (games, banner, maintenance) for the online screens
  useEffect(startSettings, []);

  useEffect(() => {
    const t = setTimeout(() => setIntroShown(true), 900);
    return () => clearTimeout(t);
  }, []);

  // Home doesn't wait for a sleeping server: it shows at once (from the cached account) with a Connecting… line.
  // Only a tab that was in a room waits, so the room comes back without Home flashing first.
  const [waited, setWaited] = useState(false);
  const [seatRoom] = useState(() => loadTabSession()?.code ?? null);
  const resuming = seatRoom !== null;
  // online is not enough: the server is still asked for the seat (after a reload, or just over from the other app)
  const [seatLate, setSeatLate] = useState(false);
  const seatDue = resuming && !inRoom && !seatLate && (status === 'online' ? rejoining : navigator.onLine);
  useEffect(() => {
    const t = setTimeout(() => setSeatLate(true), SEAT_WAIT_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!introShown || seatDue) return;
    const ready = status === 'online' && !auth.checking;
    const known = !auth.checking || auth.user !== null || waited;
    if (ready || (!resuming && known) || (resuming && waited && status !== 'online' && known)) setBooted(true);
  }, [status, auth.checking, auth.user, introShown, waited, resuming, seatDue]);

  // once inside a room the invite link has done its job
  useEffect(() => {
    if (inRoom) clearInvite();
  }, [inRoom]);

  // invite notifications are on by default: a phone that already allows them is signed up without asking
  const userId = auth.user?.id ?? null;
  useEffect(() => {
    if (userId && auth.pushInvites === true) void autoPush(auth.token, userId);
  }, [userId, auth.pushInvites, auth.token]);

  // the home grid marks the game this phone played last
  const playingGame = view?.phase === 'playing' ? view.config.game : null;
  useEffect(() => {
    if (!playingGame) return;
    markPlayed(playingGame);
    countPlayed(playingGame);
  }, [playingGame]);

  // in the room, the card tables start downloading before the game starts
  const roomGame = view?.phase === 'lobby' ? view.config.game : null;
  useEffect(() => {
    if (roomGame === 'crazy7') void loadCrazy7().catch(() => {});
    else if (roomGame === 'rang') void loadRang().catch(() => {});
    else if (roomGame === 'bluff') void loadBluff().catch(() => {});
  }, [roomGame]);

  // coins and stats change when a game is settled; show the new numbers
  useEffect(() => {
    if (settled) void refresh();
  }, [settled, refresh]);

  // a game's price leaves my coins as it starts
  const paidGame = view?.phase === 'playing' && !!view.fee && amSeated(view);
  useEffect(() => {
    if (paidGame) void refresh();
  }, [paidGame, refresh]);
  // and it can come back when a game is stopped: back in the lobby, the room says I have more
  const lobbyCoins = view?.phase === 'lobby' ? (view.players.find((p) => p.id === view.meId)?.coins ?? null) : null;
  useEffect(() => {
    if (lobbyCoins !== null && getSettings()?.coins && auth.user && lobbyCoins > auth.user.coins) void refresh();
  }, [lobbyCoins, refresh]);

  // shared seats: tables play the seat I share as me (selfId keeps my own id for the chrome)
  const tableView = useMemo(() => (view ? seatView(view) : null), [view]);

  let screen;
  // a new screen gets a fresh error boundary
  const screenKey = replaced ? 'replaced' : !view ? (offline ? 'offline' : adminOpen ? 'admin' : cupsOpen ? 'cups' : cupLink ? 'cuplink' : 'home') : view.phase === 'lobby' ? 'lobby' : `table:${view.config.game}`;
  if (offline && !view && !replaced) {
    // needs no server, so it doesn't wait for the intro
    screen = <OfflineApp onExit={() => setOffline(false)} myName={auth.user?.displayName} />;
  } else if (!booted && !replaced) {
    screen = <Splash status={status} line={seatRoom ? `Taking your seat in room ${seatRoom}…` : undefined} />;
  } else if (replaced) {
    screen = (
      <main className="screen center-screen">
        <h2>Opened somewhere else</h2>
        <p className="muted">This game is now open in another tab or phone.</p>
        <button className="btn primary" onClick={actions.reclaim}>
          Play here instead
        </button>
      </main>
    );
  } else if (!view && adminOpen && auth.user?.role === 'admin') {
    screen = <AdminPanel auth={auth} onBack={() => setAdminOpen(false)} onWatch={(code) => actions.adminWatch(code, auth.user?.displayName ?? 'Admin')} />;
  } else if (!view && cupsOpen) {
    screen = <CupsScreen source={cups} />;
  } else if (!view && cupLink) {
    screen = <CupLanding source={cups} auth={auth} />;
  } else if (!view) {
    screen = (
      <Home
        status={status}
        connectionId={connectionId}
        actions={actions}
        auth={auth}
        onOpenAdmin={() => setAdminOpen(true)}
        pendingWatch={pendingWatch}
        onOffline={() => setOffline(true)}
        onCups={openCups}
      />
    );
  } else if (view.phase === 'lobby' && view.cupMatch) {
    // a cup match room: who's expected and the countdown, no room settings
    screen = <CupMatchLobby view={view} actions={actions} source={cups} />;
  } else if (view.phase === 'lobby') {
    screen = <Lobby view={view} actions={actions} auth={auth} nudged={nudged} />;
  } else if (isPlugged(view.config.game)) {
    // registry games (Ludo, ...): one route for all of them
    screen = <PluggedTable kind={view.config.game} view={tableView ?? view} actions={actions} bubbles={bubbles} auth={auth} notes={notes} />;
  } else if (view.config.game === 'rang') {
    screen = <RangTable view={tableView ?? view} actions={actions} bubbles={bubbles} auth={auth} notes={notes} />;
  } else if (view.config.game === 'crazy7') {
    screen = <Crazy7Table view={tableView ?? view} actions={actions} bubbles={bubbles} auth={auth} notes={notes} />;
  } else {
    screen = <Table view={tableView ?? view} actions={actions} bubbles={bubbles} auth={auth} notes={notes} />;
  }

  const invite = invites[invites.length - 1];
  const roomCtx = useMemo(() => ({ view: replaced ? null : view, actions }), [view, actions, replaced]);
  const seatedInGame = view?.phase === 'playing' && amSeated(view);

  return (
    <RoomCtx.Provider value={roomCtx}>
      <ErrorBoundary key={screenKey} where={screenKey} onHome={view ? actions.goHome : () => (setAdminOpen(false), setOffline(false), closeCups())}>
        <Suspense fallback={null}>{screen}</Suspense>
      </ErrorBoundary>
      {/* shop win bursts and entry flashes, for both games and the lobby */}
      <ShopFx view={replaced ? null : view} />
      {/* offline or still getting my seat back: the table dims and takes no taps */}
      <ReconnectOverlay show={!!view && !replaced && (status !== 'online' || rejoining)} seated={amSeated(view)} />
      {lostGame && <LostGameCard priced={lostGame.priced} onHome={actions.clearLostGame} />}
      {view && !replaced && <SeatHeld view={view} />}
      {/* an admin who came from the Admin section: hidden or shown, over any table and the result page (the lobby has it in its own layout) */}
      {view && !replaced && view.adminWatch && (view.phase !== 'lobby' || !!view.cupMatch) && <AdminWatchBar view={view} actions={actions} />}
      {/* sharing a seat: who I play it with, small, over any table */}
      {view && !replaced && view.phase !== 'lobby' && <SharedSeatTag view={view} />}
      {/* sideways at a table: only errors and big moments pop up; every move is in the table info panel */}
      <Toasts notes={land && view?.phase === 'playing' ? notes.filter((n) => n.loud || QUIET_IN_GAME.indexOf(n.kind) === -1) : notes} />
      <Reactions items={reactions} />
      <LiveVoiceSync view={replaced ? null : view} />
      <CupVoiceSync roomCup={replaced ? null : (view?.cupMatch?.cupId ?? null)} />
      {/* people asking me to let them in, top right on any screen */}
      <JoinAsks view={replaced ? null : view} onAnswer={actions.admit} />
      <Flyers items={flyers} onDone={actions.dropFlyer} />
      <FunLayer />
      <FriendOnline auth={auth} inLobby={view?.phase === 'lobby'} onInvite={actions.invite} />
      {invite && (
        <InvitePopup
          invite={invite}
          inGame={seatedInGame}
          onJoin={() => void actions.acceptInvite(invite, auth.user?.displayName ?? loadName())}
          onIgnore={() => actions.dismissInvite(invite.key)}
        />
      )}
      {/* cups: my match is ready (a pill over the table while I'm playing), a friend's cup invite; held back while another popup is up */}
      {auth.user && !replaced && <CupAlerts source={cups} busy={seatedInGame} hidden={!!invite || auth.bonus > 0} />}
      {auth.bonus > 0 && !invite && <BonusPopup amount={auth.bonus} streak={auth.user?.loginStreak} onClose={auth.clearBonus} />}
      {/* admin gifts after the daily bonus popup */}
      {auth.gifts.length > 0 && auth.bonus === 0 && !invite && <GiftPopup gifts={auth.gifts} onClose={auth.clearGifts} />}
      {auth.rescue && auth.bonus === 0 && auth.gifts.length === 0 && !invite && <RescueCard paid={auth.rescue} onDone={auth.clearRescue} />}
      {/* new looks after a level-up: only on Home or in a lobby, after the other pop-ups */}
      <LooksUnlockedPopup
        userId={auth.user?.id ?? null}
        level={auth.user ? myLevel : null}
        hold={!booted || replaced || offline || adminOpen || cupsOpen || (!!view && view.phase !== 'lobby') || !!invite || auth.bonus > 0 || auth.gifts.length > 0}
      />
      {/* private rooms: the remove vote over any screen, and the PIN a locked room asks for */}
      <VoteBanner view={replaced ? null : view} actions={actions} />
      <PinPrompt ask={pinAsk} onJoin={(pin) => pinAsk && void actions.join(pinAsk.code, pinAsk.name, pin)} onClose={actions.clearPinAsk} />
      {/* phones held upright: turn sideways (shown by CSS only in portrait on touch screens) */}
      <RotateGate />
    </RoomCtx.Provider>
  );
}
