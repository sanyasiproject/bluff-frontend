// My looks: a game's slots as rows of design tiles (emoji, name, ring on my pick, 🔒 Level N when locked), the lobby's 🎨 My look button and sheet,
// and the Profile page with every game in catalog order (Ludo and Saanp Seedhi open the Ludo looks, the card games the card back and table picker)
import '../styles/my-looks.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LudoLookRows } from '../games/ludo/LudoLooks';
import { cx } from '../lib/cards';
import { saveGameLook, useGameLook } from '../lib/gameLooks';
import { GAME_CATALOG, GAME_LOOKS, gameInfo, type GameKind, type GameLookSlot } from '../types';
import type { Auth } from '../useAuth';
import { FullPage } from './FullPage';
import { LookPicker } from './LookPicker';
import { Backdrop } from './Overlays';

/** games dressed with the Ludo looks, and the card games (card back and table) */
const LUDO_KINDS: readonly GameKind[] = ['ludo', 'snakes'];
const CARD_KINDS: readonly GameKind[] = ['bluff', 'crazy7', 'rang'];

/** who sees a slot's design */
const SHOWS: Record<GameLookSlot['shows'], string> = { mine: 'Everyone sees it', turn: 'Everyone sees it on your turn', self: 'Only you see it' };

/** the game has a look to pick in the lobby */
export const hasMyLook = (kind: GameKind): boolean => !!GAME_LOOKS[kind] || LUDO_KINDS.includes(kind);

/** one game's slots as tile rows; a tap on a locked tile says its level */
export function LookTiles({ kind, level }: { kind: GameKind; level: number }) {
  const picks = useGameLook(kind, level);
  const [note, setNote] = useState<{ slot: string; text: string } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const say = (slot: string, text: string) => {
    setNote({ slot, text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), 2500);
  };
  return (
    <div className="ml-slots">
      {(GAME_LOOKS[kind] ?? []).map((s) => (
        <div key={s.slot} className="ml-slot">
          <p className="ml-slot-head">
            <b>{s.name}</b>
            <small>{SHOWS[s.shows]}</small>
          </p>
          <div className="ml-tiles" role="radiogroup" aria-label={s.name}>
            {s.looks.map((l) => {
              const locked = l.level > level;
              const on = picks[s.slot] === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={locked}
                  className={cx('ml-tile', on && 'on', locked && 'locked')}
                  onClick={() => (locked ? say(s.slot, `Unlocks at level ${l.level}`) : saveGameLook(kind, s.slot, l.id))}
                >
                  <span className="ml-emoji" aria-hidden>
                    {l.emoji}
                  </span>
                  <b>{l.name}</b>
                  {locked && <small>{`🔒 Level ${l.level}`}</small>}
                </button>
              );
            })}
          </div>
          {note?.slot === s.slot && (
            <p key={note.text} className="ml-note" role="status">
              {`🔒 ${note.text}`}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/** a looks sheet: the title and Done stay put, the tiles scroll between them on a short screen */
function LooksSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Backdrop onClose={onClose} panel="ml-sheet">
      <h3>{title}</h3>
      <div className="ml-sheet-body">{children}</div>
      <button className="btn ghost block" onClick={onClose}>
        Done
      </button>
    </Backdrop>
  );
}

/** the lobby sheet: just this game's look */
export function MyLookSheet({ kind, level, guest, host, onClose }: { kind: GameKind; level: number; guest: boolean; host?: boolean; onClose: () => void }) {
  return (
    <LooksSheet title={`🎨 My look · ${gameInfo(kind).name}`} onClose={onClose}>
      {LUDO_KINDS.includes(kind) ? <LudoLookRows level={level} host={host} /> : <LookTiles kind={kind} level={level} />}
      {guest && <p className="ml-guest">Log in and level up to unlock more</p>}
    </LooksSheet>
  );
}

/** the lobby's small 🎨 My look button, for games with looks (`className` replaces its own look, e.g. the felt's ghost button) */
export function MyLookButton({ kind, level, guest, host, className }: { kind: GameKind; level: number; guest: boolean; host?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!hasMyLook(kind)) return null;
  return (
    <>
      <button type="button" className={className ?? 'ml-btn'} onClick={() => setOpen(true)}>
        🎨 My look
      </button>
      {/* on the body: the felt's 3D layer would trap it under the room's top bar */}
      {open && createPortal(<MyLookSheet kind={kind} level={level} guest={guest} host={host} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

/** Profile → Looks → My looks: every game in catalog order */
export function MyLooksPage({ auth, level, onClose }: { auth: Auth; level: number; onClose: () => void }) {
  const guest = !auth.user;
  const [sheet, setSheet] = useState<'ludo' | 'cards' | null>(null);
  const games = GAME_CATALOG.filter((g) => GAME_LOOKS[g.kind] || LUDO_KINDS.includes(g.kind) || CARD_KINDS.includes(g.kind));
  return (
    <FullPage title="My looks" onBack={onClose} className="ml-page">
      <p className="ml-intro">
        <span>Pick how your pieces look in each game; new designs unlock as you level up.</span>
        <b className="ml-level">{`Your level: ${level}`}</b>
      </p>
      {guest && <p className="ml-guest">Log in and level up to unlock more</p>}
      <div className="ml-games">
        {games.map((g) => (
          <section key={g.kind} className="ml-game">
            <h3>
              <span aria-hidden>{g.emoji}</span> {g.name}
            </h3>
            {GAME_LOOKS[g.kind] ? (
              <LookTiles kind={g.kind} level={level} />
            ) : LUDO_KINDS.includes(g.kind) ? (
              <button type="button" className="ml-link" onClick={() => setSheet('ludo')}>
                🎲 Board, gotis & dice ›
              </button>
            ) : (
              <button type="button" className="ml-link" onClick={() => setSheet('cards')}>
                🃏 Card back & table ›
              </button>
            )}
          </section>
        ))}
      </div>
      {sheet === 'ludo' && (
        <LooksSheet title="🎲 Ludo looks" onClose={() => setSheet(null)}>
          <LudoLookRows level={level} />
        </LooksSheet>
      )}
      {sheet === 'cards' && (
        <LooksSheet title="🃏 Card back & table" onClose={() => setSheet(null)}>
          {guest ? <p className="ml-guest">Log in to pick a card back and table</p> : <LookPicker auth={auth} />}
        </LooksSheet>
      )}
    </FullPage>
  );
}
