// Sadak Sprint's standings: one small see-through list in the road's top-left corner, in live race order (the same numbers as the car badges), You for me, the time once home, chat bubbles beside the row
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { SPRINT_HZ } from '../../types';
import type { ChatBubble } from '../../useBluff';

interface Props {
  /** the cars in live race order */
  ids: string[];
  rankOf: (id: string) => number;
  colorOf: (id: string) => string;
  /** a player's name ("You" for me) */
  nameOf: (id: string) => string;
  /** my id when I race */
  me: string | null;
  finOf: (id: string) => number | null;
  bubbleOf: (id: string) => ChatBubble | null;
  /** a car that just crossed the line: its row glows a moment */
  flash: string | null;
  /** tap a row (someone else's) for the emoji sheet; off while I drive */
  onTap?: (id: string) => void;
}

export function Board({ ids, rankOf, colorOf, nameOf, me, finOf, bubbleOf, flash, onTap }: Props) {
  return (
    <ol className="sr-board">
      {ids.map((id) => {
        const fin = finOf(id);
        const mine = id === me;
        const b = bubbleOf(id);
        const inner = (
          <>
            <i className={cx('sr-rk', mine && 'me')} data-no-translate>
              {rankOf(id)}
            </i>
            <b className="sr-nm" data-no-translate={mine ? undefined : true}>
              {nameOf(id)}
            </b>
            {fin !== null && <small data-no-translate>{`🏁${(fin / SPRINT_HZ).toFixed(1)}`}</small>}
          </>
        );
        return (
          <li key={id} data-member={id} className={cx(mine && 'me', fin !== null && 'done', flash === id && 'flash')} style={{ '--c': colorOf(id) } as CSSProperties}>
            {onTap && !mine ? (
              <button type="button" className="sr-row" onClick={() => onTap(id)}>
                {inner}
              </button>
            ) : (
              <span className="sr-row">{inner}</span>
            )}
            {b && (
              <span key={b.key} className={cx('sr-bub', b.typed && 'typed')} data-no-translate>
                {b.typed ? <i className="typed-line">{b.text}</i> : b.text}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
