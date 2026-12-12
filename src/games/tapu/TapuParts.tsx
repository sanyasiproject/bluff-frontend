// Tapu's small parts: the turn's two steps on the mover's card, and the end recap with the final island
import type { TapuView } from '../../types';
import { cx } from '../../lib/cards';
import { TapuBoard } from './TapuBoard';

/** 👣 Step › 🌊 Sink: the live one lit in the mover's colour, the done one ticked */
export function TurnTrack({ step, mine }: { step: 'move' | 'sink'; mine: boolean }) {
  return (
    <span className={cx('tp-track', mine && 'mine')} role="status">
      <b className={cx(step === 'move' ? 'on' : 'done')}>
        <i aria-hidden>{step === 'move' ? '👣' : '✓'}</i>
        <span>Step</span>
      </b>
      <b className={cx(step === 'sink' && 'on')}>
        <i aria-hidden>🌊</i>
        <span>Sink</span>
      </b>
    </span>
  );
}

/** the game in numbers beside the island as it ended */
export function TapuRecap({ tv, colors, looks, nameOf }: { tv: TapuView; colors: readonly string[]; looks?: readonly string[]; nameOf: (id: string) => string }) {
  const sunk = tv.tiles.filter((t) => !t).length;
  const left = tv.tiles.length - sunk;
  const firstOut = tv.out[0];
  const champ = tv.winner ? tv.seats.indexOf(tv.winner) : -1;
  return (
    <div className="tp-recap">
      <div className="tp-recap-map" aria-hidden>
        <TapuBoard mini size={tv.size} tiles={tv.tiles} pieces={tv.pieces} colors={colors} looks={looks} champ={champ} />
      </div>
      <div className="tp-recap-side">
        <ul className="tp-recap-stats">
          <li>
            <b>{tv.moves}</b>
            <small>turns</small>
          </li>
          <li>
            <b>{sunk}</b>
            <small>tiles sunk</small>
          </li>
          <li>
            <b>{left}</b>
            <small>tiles left</small>
          </li>
        </ul>
        {firstOut && (
          <p className="tp-recap-line">
            <span>🪤 First out</span>
            <b data-no-translate>{nameOf(firstOut)}</b>
          </p>
        )}
      </div>
    </div>
  );
}
