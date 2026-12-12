// The chalk slate: round pips, the target in a chalk bullseye, the chalk-stick timer, six wooden tiles, made tiles with how they were made, the working line and the signs on the ledge
import { useRef, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import type { AnkOp, AnkStep, AnkView } from '../../types';
import { ANK_OPS, madeCaption, OP_NAME, OP_SIGN, preview } from './lib';

interface Props {
  round: number;
  rounds: number;
  phase: AnkView['phase'];
  target: number;
  count: number;
  /** time left as a share of the round, 0–1 */
  share: number;
  left: number;
  live: boolean;
  locked: boolean;
  steps: AnkStep[];
  values: number[];
  used: Set<number>;
  pick: number | null;
  op: AnkOp | null;
  give: number | null;
  /** a made tile that hits the target, or null */
  exact: number | null;
  /** bumps when a step just hit the target */
  hit: number;
  prompt: string;
  oops: { key: number; text: string } | null;
  onTile: (i: number) => void;
  onHold: (i: number) => void;
  onOp: (o: AnkOp) => void;
  /** my tile design (GAME_LOOKS ank tiles): classic maple when missing; made tiles and the gold / used marks stay */
  look?: string;
}

function Tile({ i, v, cls, live, onTile, onHold, k, cap }: { i: number; v: number; cls: string; live: boolean; onTile: (i: number) => void; onHold: (i: number) => void; k: number; cap?: string }) {
  const timer = useRef(0);
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  return (
    <button
      type="button"
      className={cx('ak-tile', cls)}
      style={{ ['--k' as string]: k } as CSSProperties}
      disabled={!live}
      data-i={i}
      onPointerDown={() => {
        held.current = false;
        stop();
        timer.current = window.setTimeout(() => {
          held.current = true;
          onHold(i);
        }, 450);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (held.current) return void (held.current = false);
        onTile(i);
      }}
      aria-label={`Number ${v}`}
    >
      <b data-no-translate>{v}</b>
      {cap && (
        <small className="ak-cap" data-no-translate>
          {cap}
        </small>
      )}
    </button>
  );
}

/** the step being written: number, sign, number = result, with empty chalk boxes still to fill */
function WorkLine({ values, pick, op }: { values: number[]; pick: number | null; op: AnkOp | null }) {
  const slot = (v: string | number | null, cls?: string) => <span className={cx('ak-slot', v === null && 'empty', cls)}>{v ?? ''}</span>;
  return (
    <span className="ak-work" data-no-translate>
      {slot(pick !== null ? values[pick] : null, 'num')}
      {slot(op ? OP_SIGN[op] : null, 'sign')}
      {slot(null, 'num')}
      <i>=</i>
      {slot(preview(values, pick, op, null) ?? '?', 'res')}
    </span>
  );
}

export function AnkSlate(p: Props) {
  const showNums = p.phase !== 'countdown' && p.values.length >= 6;
  const hurry = p.phase === 'play' && p.left <= 10 && !p.locked;
  const last = p.values.length - 1;
  const tileCls = (i: number) =>
    cx(p.used.has(i) && 'used', p.pick === i && 'picked', p.give === i && 'give', i >= 6 && 'made', i === last && i >= 6 && 'fresh', p.exact === i && 'hit', i < 6 && p.values[i] >= 25 && 'big');
  const tile = (i: number, k: number, cap?: string) => <Tile key={`${i}-${p.values[i]}`} i={i} k={k} cap={cap} v={p.values[i]} cls={tileCls(i)} live={p.live} onTile={p.onTile} onHold={p.onHold} />;
  const made = p.steps.map((s, k) => (6 + k < p.values.length ? tile(6 + k, k, madeCaption(p.values, s)) : null));
  const building = p.live && p.pick !== null;

  return (
    <div className={cx('ak-board', p.live && 'live', p.locked && 'locked', hurry && 'hurry', `ph-${p.phase}`, p.look && p.look !== 'classic' && `tl-${p.look}`)}>
      <div className="ak-slate">
        <div className="ak-head">
          <span className="ak-round">
            <span className="ak-pips" aria-hidden>
              {Array.from({ length: p.rounds }, (_, k) => (
                <i key={k} className={cx(k + 1 < p.round && 'done', k + 1 === p.round && 'now')} />
              ))}
            </span>
            <small>{`Round ${p.round}/${p.rounds}`}</small>
          </span>
          <div className={cx('ak-target', p.exact !== null && 'hit')} aria-label={p.target ? `Target ${p.target}` : 'Target coming'}>
            <small>Target</small>
            <b key={p.target} data-no-translate>
              {p.target || '???'}
            </b>
            {p.exact !== null && <i key={p.hit} className="ak-ring" aria-hidden />}
          </div>
          <span className={cx('ak-left', hurry && 'hurry')} role="timer" aria-label={`${p.left} seconds left`}>
            {p.phase === 'play' && !p.locked && (
              <>
                <b key={hurry ? p.left : 'n'} data-no-translate>
                  {p.left}
                </b>
                <small>sec</small>
              </>
            )}
          </span>
        </div>
        <div className="ak-stick" aria-hidden>
          <i style={{ transform: `scaleX(${p.phase === 'play' ? p.share : p.phase === 'countdown' ? 1 : 0})` }} />
        </div>
        <div className="ak-tiles">
          {showNums ? [0, 1, 2, 3, 4, 5].map((i) => tile(i, i)) : [0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="ak-tile back" style={{ ['--k' as string]: i } as CSSProperties} />)}
        </div>
        <p className={cx('ak-line', p.oops && 'bad', p.exact !== null && !p.oops && 'win')} key={p.oops?.key ?? (building ? 'w' : p.prompt)} aria-live="polite">
          {p.oops ? p.oops.text : building ? <WorkLine values={p.values} pick={p.pick} op={p.op} /> : p.prompt}
        </p>
        <div className={cx('ak-made', !made.length && 'empty')}>{made.length ? made : <span className="ak-made-hint">{p.live ? 'New numbers you make land here' : ''}</span>}</div>
        {p.exact !== null && p.live && (
          <b key={p.hit} className="ak-stamp" aria-hidden>
            Exact!
          </b>
        )}
        {p.phase === 'countdown' && p.count > 0 && (
          <div className="ak-count" aria-live="polite">
            <small>{`Round ${p.round} of ${p.rounds}`}</small>
            <b key={p.count} data-no-translate>
              {p.count}
            </b>
            <span>Same numbers for everyone. Get ready!</span>
          </div>
        )}
      </div>
      <div className="ak-ledge">
        <span className="ak-chalk c1" aria-hidden />
        <div className="ak-ops">
          {ANK_OPS.map((o) => (
            <button key={o} type="button" className={cx('ak-op', p.op === o && 'on', p.live && p.pick !== null && !p.op && 'ask')} disabled={!p.live} onClick={() => p.onOp(o)} aria-label={OP_NAME[o]}>
              {OP_SIGN[o]}
            </button>
          ))}
        </div>
        <span className="ak-duster" aria-hidden />
      </div>
    </div>
  );
}
