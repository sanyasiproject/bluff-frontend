// A finished round on a slate: everyone's answer on a number line round the target, a row each (value, how far, points, running total), steps on tap, and the best solution
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { ANK_FIRST_BONUS, ankPoints, ankStepText, type AnkAnswer, type AnkReveal } from '../../types';
import { bandOf, offText, valuesOf } from './lib';
import { ankSfx } from './sounds';

interface Props {
  r: AnkReveal;
  rounds: number;
  ids: string[];
  meId: string;
  name: (id: string) => string;
  /** totals after this round (the running scoreboard), or null on a look back */
  totals?: Record<string, number> | null;
  /** seconds to the next round, or null */
  next: number | null;
  /** play the exact chime and confetti (live reveal, not a look back) */
  fresh?: boolean;
  onClose?: () => void;
  onBack?: () => void;
}

export function stepsLine(nums: number[], steps: RoundSteps): string {
  const vals = valuesOf(nums, steps);
  return steps.map((s) => ankStepText(vals, s)).join(' · ');
}
type RoundSteps = AnkReveal['best'];

/** a round's points with the first-exact bonus (from the distance, so it never counts the bonus twice) */
export const roundPts = (a: AnkAnswer | null | undefined) => (a ? ankPoints(a.diff) + (a.first ? ANK_FIRST_BONUS : 0) : 0);

const SPAN = 12;
/** where an answer sits on the line: 50% is the target, ±10 near the ends; further off pins to the edge */
const posOf = (v: number, target: number) => 50 + (Math.max(-SPAN, Math.min(SPAN, v - target)) / SPAN) * 46;

/** the target in the middle, bands for within 5 and 10, a pin per player */
function NumberLine({ r, rows, meId, name }: { r: AnkReveal; rows: string[]; meId: string; name: (id: string) => string }) {
  const seen = new Map<number, number>();
  // more than 5 on one spot (6 to 8 players): two columns, so the stack is no taller than 5 pins
  const at = (id: string) => Math.round(posOf(r.answers[id]!.value, r.target));
  const count = new Map<number, number>();
  for (const id of rows) if (r.answers[id]) count.set(at(id), (count.get(at(id)) ?? 0) + 1);
  return (
    <div className="ak-nl" aria-hidden>
      <div className="ak-nl-bar">
        <i className="b10" />
        <i className="b5" />
        <i className="b0" />
      </div>
      {[-10, -5, 5, 10].map((d) => (
        <span key={d} className="ak-nl-tick" style={{ left: `${posOf(r.target + d, r.target)}%` }} data-no-translate>
          {d > 0 ? `+${d}` : `−${-d}`}
        </span>
      ))}
      <span className="ak-nl-mid" data-no-translate>
        {r.target}
      </span>
      {rows.map((id, k) => {
        const a = r.answers[id];
        if (!a) return null;
        const x = Math.round(posOf(a.value, r.target));
        const up = seen.get(x) ?? 0;
        seen.set(x, up + 1);
        const pair = (count.get(x) ?? 0) > 5;
        const off = a.value - r.target;
        return (
          <span
            key={id}
            className={cx('ak-pin', `b-${bandOf(a.diff)}`, id === meId && 'me', Math.abs(off) > SPAN && (off < 0 ? 'far-l' : 'far-r'))}
            style={{ left: `${x}%`, ['--up' as string]: pair ? Math.floor(up / 2) : up, ['--dx' as string]: pair ? `${up % 2 ? 10 : -10}px` : '0px', ['--k' as string]: k } as CSSProperties}
          >
            <b data-no-translate>{Array.from(name(id).trim())[0]?.toUpperCase() ?? '?'}</b>
          </span>
        );
      })}
    </div>
  );
}

export function RoundBoard({ r, rounds, ids, meId, name, totals, next, fresh, onClose, onBack }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const pts = (id: string) => roundPts(r.answers[id]);
  const rows = [...ids].sort((a, b) => pts(b) - pts(a) || (r.answers[a]?.diff ?? 1e9) - (r.answers[b]?.diff ?? 1e9));
  const mine = r.answers[meId];
  // places before and after this round, for the ▲ on a climb
  const before = (id: string) => (totals?.[id] ?? 0) - pts(id);
  const placeIn = (id: string, f: (x: string) => number) => 1 + ids.filter((o) => f(o) > f(id)).length;
  const climbed = (id: string) => !!totals && r.round > 1 && placeIn(id, (x) => totals[x] ?? 0) < placeIn(id, before);

  useEffect(() => {
    if (!fresh) return;
    ankSfx.reveal();
    if (!mine || mine.diff !== 0) return;
    const c = window.setTimeout(() => ankSfx.exact(), 300);
    const t = window.setTimeout(() => confettiAt(box.current?.querySelector('.ak-rv-row.me'), { count: 50, spread: 1.1 }), 450);
    return () => {
      window.clearTimeout(c);
      window.clearTimeout(t);
    };
  }, [r.round]);

  const best = r.best.length ? stepsLine(r.nums, r.best) : `${r.bestValue}`;
  return (
    <div ref={box} className="ak-reveal" role="dialog" aria-label={`Round ${r.round} results`}>
      <header className="ak-rv-head">
        {onBack && (
          <button type="button" className="icon-btn ak-rv-back" aria-label="Back" onClick={onBack}>
            ‹
          </button>
        )}
        <b className="ak-rv-title">{r.round >= rounds ? 'Last round' : `Round ${r.round} of ${rounds}`}</b>
        <span className="ak-rv-nums" data-no-translate>
          {r.nums.map((n, k) => (
            <i key={k} className={cx(n >= 25 && 'big')}>
              {n}
            </i>
          ))}
        </span>
        {next !== null && next > 0 && <span className="ak-rv-next">{`Next round in ${next}`}</span>}
        {onClose && (
          <button type="button" className="icon-btn ak-rv-x" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        )}
      </header>
      <NumberLine r={r} rows={rows} meId={meId} name={name} />
      <ul className="ak-rv-list">
        {rows.map((id, k) => {
          const a = r.answers[id];
          return (
            <li key={id} className={cx('ak-rv-row', id === meId && 'me', `b-${a ? bandOf(a.diff) : 'none'}`, open === id && 'open')} style={{ ['--k' as string]: k } as CSSProperties}>
              <button type="button" className="ak-rv-main" disabled={!a?.steps.length} onClick={() => setOpen(open === id ? null : id)}>
                <span className="ak-rv-name" data-no-translate>
                  {name(id)}
                </span>
                <b className="ak-rv-val" data-no-translate>
                  {a ? a.value : '—'}
                </b>
                <span className="ak-rv-off">{a ? offText(a.diff) : 'No answer'}</span>
                <span className="ak-rv-pts">
                  {a?.first && <i className="ak-first">+1 first</i>}
                  <strong>{`+${roundPts(a)}`}</strong>
                </span>
                {totals && (
                  <span className="ak-rv-total">
                    {climbed(id) && <i className="ak-up">▲</i>}
                    <b data-no-translate>{totals[id] ?? 0}</b>
                  </span>
                )}
              </button>
              {open === id && a && (
                <p className="ak-rv-steps" data-no-translate>
                  {stepsLine(r.nums, a.steps) || `${a.value}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="ak-rv-best">
        <span>{r.bestValue === r.target ? '⭐ Best:' : '⭐ Closest:'}</span>
        <b data-no-translate>{best}</b>
      </p>
    </div>
  );
}
