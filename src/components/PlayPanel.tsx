import { invitePin } from '../lib/invite';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { GameArt } from '../art/GameArt';
import { Icon } from '../art/icons';
import { PriceBox } from '../coins/PriceTag';
import { openCup } from '../cups/nav';
import { LearnButton } from '../learn/LearnButton';
import { useSettings } from '../lib/settings';
import { gameInfo, type GameKind } from '../types';
import type { Auth } from '../useAuth';
import type { Actions, PendingWatch } from '../useBluff';

interface Props {
  auth: Auth;
  actions: Actions;
  online: boolean;
  busy: boolean;
  go: (fn: () => Promise<unknown>) => Promise<void>;
  /** the guest name field */
  name: string;
  setName: (name: string) => void;
  /** the account name, or the guest name */
  playName: string;
  /** guest play is off and this is a guest */
  locked: boolean;
  /** maintenance: creating and joining are paused (rejoining is on Home) */
  maintenance?: boolean;
  invite: string | null;
  onDropInvite: () => void;
  pendingWatch: PendingWatch | null;
  serverStatus: ReactNode;
  onAccount: (sheet: 'login' | 'register') => void;
  onHowTo: () => void;
  onClose: () => void;
  /** the game a new room starts in (picked on the home grid) */
  game?: GameKind;
}

/** Home's Play panel: create a room or join one with a code (or the invite / waiting / locked states) */
export function PlayPanel(p: Props) {
  const { auth, actions, online, busy, go, playName, invite, pendingWatch } = p;
  const [code, setCode] = useState('');
  const info = gameInfo(p.game ?? 'bluff');
  const settings = useSettings();
  const paused = !!p.maintenance;
  const pausedLine = paused ? <p className="hp-maint">🛠️ Under maintenance: new rooms and joining are paused for a little while.</p> : null;
  // 5 letters is a cup: its page opens (guests see the cup first; it waits through log in or sign up)
  const openCupCode = () => {
    openCup(code, { login: !auth.user });
    p.onClose();
  };

  const nameField = auth.user ? (
    <p className="playing-as">
      Playing as <b data-no-translate>{auth.user.displayName}</b>
    </p>
  ) : (
    <div className="hp-name">
      <label className="label" htmlFor="name">
        Your name
      </label>
      <input
        id="name"
        className="input"
        maxLength={16}
        value={p.name}
        placeholder="e.g. Ravi"
        autoComplete="nickname"
        enterKeyHint="done"
        onChange={(e) => p.setName(e.target.value)}
      />
    </div>
  );

  const guestHint =
    !auth.user && auth.accountsOn && !auth.checking && !p.locked ? (
      <p className="guest-hint">
        Playing as a <b>guest</b> · log in to earn coins and save wins
      </p>
    ) : null;

  const howTo = (
    <button
      className="link-btn hp-how"
      onClick={() => {
        p.onClose();
        p.onHowTo();
      }}
    >
      📘 How to play
    </button>
  );

  let body: ReactNode;
  if (pendingWatch) {
    body = (
      <section className="stack invite-card hp-card">
        <p className="label">{pendingWatch.askedOf ? 'Asked to join' : 'Game in progress'}</p>
        <p className="invite-room">
          Room <b>{pendingWatch.code}</b>
        </p>
        <p className="waiting-host">
          <span className="dot" />
          {pendingWatch.askedOf ? `Waiting for ${pendingWatch.askedOf} to let you in…` : 'Waiting for the host to let you watch…'}
        </p>
        <p className="muted small">You'll go straight in when they say yes.</p>
        <button className="btn ghost block" onClick={actions.cancelWatch}>
          Cancel
        </button>
      </section>
    );
  } else if (p.locked) {
    body = (
      <section className="stack guest-locked hp-card">
        <p className="lock-title">🔒 Log in to play</p>
        <p className="muted small">
          Guest play is off right now. Log in or make a free account to {invite ? `join room ${invite}` : 'create or join a room'}.
        </p>
        <div className="hp-two">
          <button className="btn primary block shine" onClick={() => p.onAccount('login')}>
            Log in
          </button>
          <button className="btn ghost block" onClick={() => p.onAccount('register')}>
            Sign up
          </button>
        </div>
      </section>
    );
  } else if (invite) {
    body = (
      <section className="stack invite-card hp-card">
        <p className="label">You're invited</p>
        <p className="invite-room">
          Room <b>{invite}</b>
        </p>
        {nameField}
        {pausedLine}
        <button className="btn primary block shine" disabled={!playName || !online || busy || paused} onClick={() => go(() => actions.join(invite, playName, invitePin()))}>
          {busy ? `Joining room ${invite}…` : `Join room ${invite}`}
        </button>
        <button className="link-btn" onClick={p.onDropInvite}>
          Create my own room instead
        </button>
      </section>
    );
  } else {
    body = (
      <section className="stack hp-card">
        {nameField}
        {pausedLine}
        <div className="hp-ways">
          <div className="hp-way">
            <p className="hp-way-title">New game</p>
            {/* the game this room starts in; the host can still change it in the lobby */}
            <div className="hp-game" style={{ '--c1': info.colors[0], '--c2': info.colors[1] } as CSSProperties}>
              <span className="hp-game-art" aria-hidden>
                <GameArt kind={info.kind} />
              </span>
              <span>
                <b>{info.name}</b>
                <small>
                  {info.minPlayers === info.maxPlayers ? info.maxPlayers : `${info.minPlayers}–${info.maxPlayers}`} players
                </small>
              </span>
              <LearnButton kind={info.kind} className="inline end" />
            </div>
            {/* what the game costs; a guest can still open the room (the host can switch games there) */}
            <PriceBox s={settings} kind={info.kind} coins={auth.user?.coins ?? null} />
            <button className="btn primary block shine" disabled={!playName || !online || busy || paused} onClick={() => go(() => actions.create(playName, info.kind))}>
              Create a room
            </button>
          </div>
          <div className="divider hp-or">
            <span>or</span>
          </div>
          <div className="hp-way">
            <p className="hp-way-title">Join with a code</p>
            <div className="join-row">
              <input
                className="input code-input"
                value={code}
                placeholder="CODE"
                aria-label="Room or cup code"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))}
              />
              {code.length === 5 ? (
                <button className="btn" disabled={busy} onClick={openCupCode}>
                  🏆 Open the cup
                </button>
              ) : (
                <button className="btn" disabled={!playName || code.length !== 4 || !online || busy || paused} onClick={() => go(() => actions.join(code, playName))}>
                  Join
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="hp-panel">
      <header className="hp-head">
        <h2 className="hp-title">
          <Icon name="play" size={24} /> Play
        </h2>
        <button className="icon-btn hp-close" aria-label="Close" onClick={p.onClose}>
          ✕
        </button>
      </header>
      {p.serverStatus}
      {guestHint}
      {body}
      {howTo}
    </div>
  );
}
