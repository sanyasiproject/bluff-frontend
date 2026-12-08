// The end of the game: a report card of every round (points in chalk badges; tap a round to see its answers), then on to the podium
import { useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import type { AnkView } from '../../types';
import { bandOf } from './lib';
import { RoundBoard, roundPts } from './RoundBoard';

interface Props {
  sv: AnkView;
  ids: string[];
  meId: string;
  name: (id: string) => string;
  placeOf: (id: string) => number;
  onNext: () => void;
}

export function EndBoard({ sv, ids, meId, name, placeOf, onNext }: Props) {
  const [look, setLook] = useState<number | null>(null);
  const shown = look !== null ? sv.history.find((h) => h.round === look) : null;
  if (shown) return <RoundBoard r={shown} rounds={sv.rounds} ids={ids} meId={meId} name={name} next={null} onBack={() => setLook(null)} />;
  const rows = [...ids].sort((a, b) => placeOf(a) - placeOf(b));
  return (
    <div className="ak-reveal ak-end" role="dialog" aria-label="Final scores">
      <header className="ak-rv-head">
        <b className="ak-rv-title">Final scores</b>
        <span className="ak-end-tip">Tap a round to see the answers</span>
        <button type="button" className="btn primary small ak-end-next" onClick={onNext}>
          See podium
        </button>
      </header>
      <div className="ak-table-wrap">
        <table className="ak-table-grid">
          <thead>
            <tr>
              <th />
              {sv.history.map((h) => (
                <th key={h.round}>
                  <button type="button" className="ak-th-btn" onClick={() => setLook(h.round)}>
                    <span>{`R${h.round}`}</span>
                    <small data-no-translate>{h.target}</small>
                  </button>
                </th>
              ))}
              <th className="ak-th-ex">🎯</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((id, k) => (
              <tr key={id} className={cx(id === meId && 'me', placeOf(id) === 1 && 'top')} style={{ ['--k' as string]: k } as CSSProperties}>
                <th scope="row">
                  <span className="ak-place" data-no-translate>
                    {placeOf(id)}
                  </span>
                  <span className="ak-end-name" data-no-translate>
                    {name(id)}
                  </span>
                </th>
                {sv.history.map((h) => {
                  const a = h.answers[id];
                  return (
                    <td key={h.round} onClick={() => setLook(h.round)}>
                      <span className={cx('ak-badge', `b-${a ? bandOf(a.diff) : 'none'}`, a?.first && 'first')} data-no-translate>
                        {a ? roundPts(a) : '–'}
                      </span>
                    </td>
                  );
                })}
                <td className="ak-ex" data-no-translate>
                  {sv.exacts[id] ?? 0}
                </td>
                <td className="ak-total" data-no-translate>
                  {sv.scores[id] ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ak-end-key">
        <span className="ak-badge b-exact">10</span>
        <small>Exact</small>
        <span className="ak-badge b-near">7</span>
        <small>Within 5</small>
        <span className="ak-badge b-close">5</span>
        <small>Within 10</small>
      </p>
    </div>
  );
}
