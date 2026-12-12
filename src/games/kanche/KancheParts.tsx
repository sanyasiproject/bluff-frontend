// Kanche Jhatka table pieces: the round meter, tilt handles with their Tilt button, gift chips, flying points, the seat rows and the game-over recap
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { KANCHE_DIRS, KANCHE_GREY, type KancheDir, type KancheView } from '../../types';
import { KancheTray } from './KancheTray';
import { DIR_ARROW, kancheColourName, kancheHex, KANCHE_SYMBOLS, lockedOf, marbleLookClass } from './lib';

/** a small marble with its colour-blind mark and its owner's look, for chips and banners */
export function MiniMarble({ colour, look }: { colour: number; look?: string }) {
  const lk = colour !== KANCHE_GREY && marbleLookClass(look);
  return (
    <i className={cx('kc-mini', colour === KANCHE_GREY ? 'grey' : `sym-${KANCHE_SYMBOLS[colour] ?? 'dot'}`, lk)} style={{ ['--c' as string]: kancheHex(colour) } as CSSProperties} aria-hidden>
      {lk && <i className="kc-swirl" />}
      <i className="kc-sym" />
    </i>
  );
}

/** "Chakkar 3/14" with a bead per round, gold "Aakhri Chakkar" in the last round */
export function RoundMeter({ round, supply }: { round: number; supply: number }) {
  const last = round >= supply;
  return (
    <div key={last ? 'last' : 'round'} className={cx('kc-round', last && 'last')} role="status">
      <span>{last ? 'Aakhri Chakkar' : `Chakkar ${round}/${supply}`}</span>
      <i className="kc-pips" aria-hidden>
        {Array.from({ length: supply }, (_, k) => (
          <i key={k} className={cx(k < round - 1 && 'done', k === round - 1 && 'now')} />
        ))}
      </i>
    </div>
  );
}

const ARROW_NAME: Record<KancheDir, string> = { up: 'Tilt up', down: 'Tilt down', left: 'Tilt left', right: 'Tilt right' };

/** the 4 tilt handles on the tray's sides: a tap shows the tilt, and that handle turns into a big Tilt button (red when it gifts) */
export function TiltHandles({ pick, live, gift, onTap }: { pick: KancheDir | null; live: boolean; gift: boolean; onTap: (dir: KancheDir) => void }) {
  return (
    <>
      {KANCHE_DIRS.map((d) =>
        pick === d ? (
          <button key={d} className={cx('kc-go', `at-${d}`, gift && 'gift')} aria-label={`${ARROW_NAME[d]} now`} onClick={() => onTap(d)}>
            <b className="kc-go-tick" aria-hidden>
              {gift ? '🎁' : '✓'}
            </b>
            <span>Tilt</span>
            <i className="kc-go-dir" aria-hidden>
              {DIR_ARROW[d]}
            </i>
          </button>
        ) : (
          <button key={d} className={cx('kc-arrow', `at-${d}`, live && 'live', live && pick && 'other')} disabled={!live} aria-label={ARROW_NAME[d]} onClick={() => onTap(d)}>
            {DIR_ARROW[d]}
          </button>
        ),
      )}
    </>
  );
}

/** chips over the tray's top right: LOCK +n (mine), GIFT +n Colour (someone else's) */
export function GiftChips({ byColour, mine, looks }: { byColour: Record<number, number>; mine: number; looks?: readonly string[] }) {
  const gifts = Object.entries(byColour)
    .map(([c, n]) => [Number(c), n] as const)
    .filter(([c, n]) => c !== mine && c !== KANCHE_GREY && n > 0);
  const own = byColour[mine] ?? 0;
  if (!gifts.length && !own) return null;
  return (
    <div className="kc-chips" role="status">
      {own > 0 && <span className="kc-chip good">{`🔒 LOCK +${own}`}</span>}
      {gifts.map(([c, n]) => (
        <span key={c} className="kc-chip gift">
          <MiniMarble colour={c} look={looks?.[c]} />
          {`GIFT +${n} ${kancheColourName(c)}`}
        </span>
      ))}
    </div>
  );
}

/** "+3" points rising from the locked group and flying to the owner's rail */
export interface Flyer {
  key: string;
  n: number;
  colour: number;
  /** where it starts on the tray (%), and which rail it flies to */
  x: number;
  y: number;
  side: 'l' | 'r';
}

export function Flyers({ items }: { items: Flyer[] }) {
  return (
    <>
      {items.map((f) => (
        <span key={f.key} className={cx('kc-fly', `to-${f.side}`)} style={{ left: `${f.x}%`, top: `${f.y}%`, ['--c' as string]: kancheHex(f.colour) } as CSSProperties} aria-hidden>
          {`+${f.n}`}
        </span>
      ))}
    </>
  );
}

/** the rows under a player's score: marbles left, lost, last tilt */
export function SeatRows({ kv, id }: { kv: KancheView; id: string }) {
  const dir = kv.lastDir[id];
  const lost = kv.lost[id] ?? 0;
  return (
    <span className="kc-seat-rows">
      <span className="kc-left" title="Marbles left">{`${kv.left[id] ?? 0} left`}</span>
      {lost > 0 && <span className="kc-lost" title="Marbles lost">{`${lost} lost`}</span>}
      {dir && (
        <span className="kc-dir" title="Last tilt">
          {DIR_ARROW[dir]}
        </span>
      )}
    </span>
  );
}

/** game over: the Kancha King, the final tray (locked groups bright) and each player's self / gifted / biggest group */
export function KancheRecap({ kv, ranking, name, king, looks }: { kv: KancheView; ranking: string[]; name: (id: string) => string; king: string | null; looks?: readonly string[] }) {
  const colour = (id: string) => (kv.gone.includes(id) ? KANCHE_GREY : Math.max(0, kv.seats.indexOf(id)));
  const marble = (id: string) => <MiniMarble colour={colour(id)} look={looks?.[colour(id)]} />;
  return (
    <div className="kc-recap">
      {king && (
        <p className="kc-king">
          {marble(king)}
          <span>{`👑 Kancha King: ${name(king)}`}</span>
        </p>
      )}
      <div className="kc-recap-body">
        <div className="kc-recap-tray">
          <KancheTray
            mini
            size={kv.size}
            cells={kv.cells}
            locked={lockedOf(kv.size * kv.size, kv.locked)}
            khatra={new Set()}
            placed={null}
            edges={new Set()}
            roll={null}
            ghost={null}
            lean={null}
            over
            looks={looks}
            canSwipe={false}
            onTapCell={() => undefined}
            onLean={() => undefined}
            onSwipe={() => undefined}
          />
        </div>
        <ul className="kc-recap-rows">
          {ranking.map((id) => (
            <li key={id}>
              {marble(id)}
              <b data-no-translate>{name(id)}</b>
              <strong>{`🔒 ${kv.score[id] ?? 0}`}</strong>
              <small>{`${kv.selfLocked[id] ?? 0} self · ${kv.gifted[id] ?? 0} gifted · biggest ${kv.biggest[id] ?? 0}`}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
