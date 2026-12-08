// The right column: my working in an exercise book (one line a step), the answer I'd give and its points, Undo / Clear / Lock answer, then who has locked
import { cx } from '../../lib/cards';
import { ankPoints, ankStepText, type AnkAnswer, type AnkStep, type AnkView } from '../../types';
import { bandOf, offText } from './lib';

interface Props {
  watching: boolean;
  phase: AnkView['phase'];
  live: boolean;
  busy: boolean;
  target: number;
  steps: AnkStep[];
  values: number[];
  /** the value index Lock sends, or null */
  answer: number | null;
  mine: AnkAnswer | null;
  /** who is in, and who has locked */
  ids: string[];
  locked: Record<string, boolean>;
  meId: string;
  name: (id: string) => string;
  onUndo: () => void;
  onClear: () => void;
  onLock: () => void;
}

/** one dot per player: filled once they lock */
function LockDots({ ids, locked, meId, name }: Pick<Props, 'ids' | 'locked' | 'meId' | 'name'>) {
  const n = ids.filter((id) => locked[id]).length;
  return (
    <div className="ak-locks">
      <span className="ak-dots" aria-hidden>
        {ids.map((id) => (
          <i key={id} className={cx(locked[id] && 'on', id === meId && 'me')} title={name(id)} />
        ))}
      </span>
      <small>{`${n} of ${ids.length} locked`}</small>
    </div>
  );
}

export function AnkPanel(p: Props) {
  if (p.watching) {
    return (
      <aside className="ak-panel watch">
        <div className="ak-book">
          <h4>Watching</h4>
          <p className="ak-note">Answers show at the end of each round</p>
        </div>
        {p.phase === 'play' && <LockDots {...p} />}
      </aside>
    );
  }
  const value = p.answer !== null ? p.values[p.answer] : null;
  const diff = value !== null && p.target ? Math.abs(value - p.target) : null;
  const pts = diff !== null ? ankPoints(diff) : 0;
  const lines = p.mine ? p.mine.steps : p.steps;
  const band = bandOf(p.mine ? p.mine.diff : diff);
  const ready = !p.mine && p.phase === 'play';
  return (
    <aside className={cx('ak-panel', p.mine && 'done')}>
      <div className="ak-book">
        <h4>My working</h4>
        <ol className="ak-steps">
          {lines.map((s, i) => (
            <li key={i} className={cx(i === lines.length - 1 && !p.mine && 'new')} data-no-translate>
              {ankStepText(p.values, s)}
            </li>
          ))}
          {lines.length === 0 && <li className="empty">{p.phase === 'play' ? 'Each step you make is written here' : 'Your steps show here'}</li>}
        </ol>
        {p.mine && (
          <span key={p.mine.value} className={cx('ak-seal', `b-${band}`)} aria-hidden>
            🔒
          </span>
        )}
      </div>
      {p.mine ? (
        <div className={cx('ak-give locked', `b-${band}`)}>
          <small>Locked answer</small>
          <b data-no-translate>{p.mine.value}</b>
          <span>{offText(p.mine.diff)}</span>
        </div>
      ) : (
        ready && (
          <div className={cx('ak-give', value === null && 'none', value !== null && `b-${band}`)}>
            <small>You give</small>
            <b data-no-translate>{value ?? '—'}</b>
            <span>{diff !== null ? `${offText(diff)} · ${pts} pts` : 'Nothing yet'}</span>
          </div>
        )
      )}
      {ready && (
        <div className="ak-btns">
          <button type="button" className="btn small ak-undo" disabled={!p.live || (!p.steps.length && p.answer === null)} onClick={p.onUndo}>
            ↩ Undo
          </button>
          <button type="button" className="btn small ak-clear" disabled={!p.live || (!p.steps.length && p.answer === null)} onClick={p.onClear}>
            Clear
          </button>
          <button type="button" className={cx('btn primary ak-lock', diff === 0 && 'gold')} disabled={!p.live || p.busy || p.answer === null} onClick={p.onLock}>
            🔒 Lock answer
          </button>
        </div>
      )}
      {(p.phase === 'play' || p.mine) && <LockDots {...p} />}
    </aside>
  );
}
