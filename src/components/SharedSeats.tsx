// Shared seats (Pair up): the host's setting, the portrait lobby's sides panel and the in-game "You & Asha" tag
import '../styles/shared-seats.css';
import { useEffect, useState } from 'react';
import { cx } from '../lib/cards';
import { lobbySides, myPartners, pairsBlock, rankedTable, selfId } from '../lib/seatShare';
import { gameInfo, pairsAllowed, type GameConfig, type RoomView } from '../types';
import type { Actions } from '../useBluff';

/** host: 👥 Pair up · 2 per side (turn-based games; off with a reason beside 2 vs 2 or a ranked table) */
export function PairsRow({ view, set }: { view: RoomView; set: (patch: Partial<GameConfig>) => void }) {
  const c = view.config;
  // older servers have no shared seats; real-time games can't share a seat
  if (c.pairs === undefined || !pairsAllowed(gameInfo(c.game))) return null;
  const block = pairsBlock(c, { teams: c.teams && c.game !== 'crazy7' && gameInfo(c.game).teams, ranked: rankedTable(c), cup: !!view.cupMatch });
  const on = c.pairs === true;
  return (
    <section className="panel pairs-panel">
      <div className={cx('setting-row', block && 'pairs-off')}>
        <div className="grow">
          <b>👥 Pair up · 2 per side</b>
          <span>{block ?? 'Two people share a side; either one can play its move'}</span>
        </div>
        {/* blocked: still lets the host turn it off */}
        {block && !on ? (
          <span className="tag dim">Off</span>
        ) : (
          <div className="mini-seg" role="group" aria-label="Pair up">
            {([[false, 'Off'], [true, 'On']] as const).map(([v, label]) => (
              <button key={label} className={cx(v === on && 'on')} aria-pressed={v === on} onClick={() => v !== on && set({ pairs: v })}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** the people of one lobby side by name, me as You */
function SideNames({ view, ids }: { view: RoomView; ids: string[] }) {
  const me = selfId(view);
  if (ids.length === 0) return <span className="muted">Empty</span>;
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && <span data-no-translate> &amp; </span>}
          {id === me ? <b>You</b> : <span data-no-translate>{view.players.find((p) => p.id === id)?.name ?? '?'}</span>}
        </span>
      ))}
    </>
  );
}

/** portrait lobby: the sides in seat order; move to a side with room, the host shuffles the pairs */
export function SidesPanel({ view, actions, isHost }: { view: RoomView; actions: Actions; isHost: boolean }) {
  const sides = lobbySides(view);
  if (!sides) return null;
  const me = selfId(view);
  // moving away never leaves my side empty (the server refuses it)
  const canLeave = (sides.find((ids) => ids.includes(me))?.length ?? 0) >= 2;
  return (
    <section className="panel sides-panel">
      <h2 className="section-title">
        👥 Sides <span className="muted">2 per side</span>
      </h2>
      <ul className="side-lines">
        {sides.map((ids, i) => {
          const mine = ids.includes(me);
          return (
            <li key={i} className={cx('side-line', mine && 'mine')}>
              <span className="side-num">{`Side ${i + 1}`}</span>
              <span className="grow">
                <SideNames view={view} ids={ids} />
              </span>
              {canLeave && !mine && ids.length < 2 && (
                <button className="btn small ghost" onClick={() => void actions.moveToSide(i)}>
                  Move here
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="muted small">Two people share a side; either one can play its move. Tap Move here to switch sides.</p>
      {isHost && view.players.length > 2 && (
        <button className="btn small ghost" onClick={() => void actions.shufflePairs()}>
          🔀 Shuffle pairs
        </button>
      )}
    </section>
  );
}

/** at a table: who I share my seat with, a small tag under the top bar for a few seconds (at the start, and when the pair changes) */
export function SharedSeatTag({ view }: { view: RoomView }) {
  const names = myPartners(view);
  const key = names ? `${view.code}:${names.join('&')}` : null;
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    setShown(key);
    const t = window.setTimeout(() => setShown(null), SHARED_TAG_MS);
    return () => window.clearTimeout(t);
  }, [key]);
  if (!names || shown !== key) return null;
  return (
    <div className="shared-seat-tag" role="status">
      {`👥 You & ${names.join(' & ')}`}
    </div>
  );
}

/** how long the "You & Asha" tag stays */
const SHARED_TAG_MS = 6000;
