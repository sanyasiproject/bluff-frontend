// The caller's stand beside the card: setup (next ball, Auto-fill, Ready, countdown) or play (call ring, last ball, recent balls, tally)
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { BINGO_MAX } from '../../types';
import { Ball } from './BingoGrid';

/** a countdown ring: seconds left in the middle */
export function Ring({ msLeft, totalMs, mine }: { msLeft: number; totalMs: number; mine?: boolean }) {
  const left = Math.ceil(Math.max(0, msLeft) / 1000);
  return (
    <span
      className={cx('bg-ring', left <= 5 && 'low', mine && 'mine')}
      style={{ '--p': Math.min(1, Math.max(0, msLeft / Math.max(1, totalMs))) } as CSSProperties}
      role="timer"
      aria-label={`${left} seconds left`}
    >
      <b data-no-translate>{left}</b>
    </span>
  );
}

/** a thin bar: how much of the 25 is done */
function Tally({ n, text }: { n: number; text: string }) {
  return (
    <div className="bg-tally">
      <span className="bg-tally-bar" aria-hidden>
        <i style={{ transform: `scaleX(${Math.min(1, n / BINGO_MAX)})` }} />
      </span>
      <span className="bg-count">{text}</span>
    </div>
  );
}

interface SetupProps {
  msLeft: number;
  totalMs: number;
  /** null for watchers */
  next: number | null;
  placed: number;
  ready: boolean;
  readyCount: number;
  players: number;
  watching: boolean;
  busy: boolean;
  onAuto: () => void;
  onReady: () => void;
}

export function SetupPanel({ msLeft, totalMs, next, placed, ready, readyCount, players, watching, busy, onAuto, onReady }: SetupProps) {
  const arranging = !watching && !ready;
  return (
    <div className={cx('bg-side setup', arranging && 'mine')}>
      <div className="bg-side-head">
        <Ring msLeft={msLeft} totalMs={totalMs} mine={arranging} />
        <span className="bg-side-title">{watching ? 'Players are arranging' : ready ? 'Locked in' : 'Arrange your grid'}</span>
      </div>
      {arranging && (
        <>
          <div className="bg-next" aria-live="polite">
            <small>{next ? 'Next number' : 'All placed'}</small>
            {next ? <Ball key={next} n={next} size="lg" className="pop" /> : <b className="bg-done-tick">✓</b>}
          </div>
          <Tally n={placed} text={`${placed} of ${BINGO_MAX} placed`} />
          <div className="bg-btns">
            <button className="btn bg-btn" disabled={busy || placed === BINGO_MAX} onClick={onAuto}>
              🎲 Auto-fill
            </button>
            <button className={cx('btn primary bg-btn shine', placed === BINGO_MAX && 'full')} disabled={busy} onClick={onReady}>
              ✓ Ready
            </button>
          </div>
        </>
      )}
      {!arranging && <span className="bg-wait">{ready ? 'Waiting for the others' : 'The calling starts soon'}</span>}
      <span className="bg-count bg-ready-count">{`✅ ${readyCount} of ${players} ready`}</span>
    </div>
  );
}

interface CallProps {
  myTurn: boolean;
  /** the caller's name ("You" for me), null when the game is over */
  caller: string | null;
  msLeft: number;
  totalMs: number;
  last: { num: number; who: string; auto: boolean; seq: number } | null;
  /** recent calls, newest first, without the last one */
  recent: number[];
  calledCount: number;
}

export function CallPanel({ myTurn, caller, msLeft, totalMs, last, recent, calledCount }: CallProps) {
  return (
    <div className={cx('bg-side play', myTurn && 'mine')}>
      {caller && (
        <div className="bg-side-head">
          <Ring msLeft={msLeft} totalMs={totalMs} mine={myTurn} />
          <span className={cx('bg-side-title', myTurn && 'big')}>{myTurn ? 'Your call!' : `${caller} is calling`}</span>
        </div>
      )}
      {myTurn && <span className="bg-side-hint">Tap a number to call it</span>}
      <div className="bg-last">
        <small>{last ? 'Last call' : 'No calls yet'}</small>
        {last ? <Ball key={last.seq} n={last.num} size="lg" className="roll" /> : <span className="bg-ball-slot" aria-hidden />}
        {last && <span className="bg-by">{last.auto ? `${last.who} (time up)` : last.who}</span>}
      </div>
      {recent.length > 0 && (
        <div className="bg-recent" aria-label="Recent calls">
          {recent.map((n, i) => (
            <span key={n} className="bg-recent-ball" style={{ '--i': i } as CSSProperties}>
              <Ball n={n} size="sm" />
            </span>
          ))}
        </div>
      )}
      <Tally n={calledCount} text={`📣 ${calledCount} of ${BINGO_MAX} called`} />
    </div>
  );
}
