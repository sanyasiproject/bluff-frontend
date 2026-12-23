import { cx } from '../lib/cards';
import { TYPED_MORE_MS } from '../lib/common';
import { useNow } from '../lib/useNow';
import type { Reaction } from '../useBluff';

const EMOJI_MS = 2400;
// messages rise, wait about a second at the top, then fade
const MESSAGE_MS = 3600;

/** big emoji, quick and typed messages floating up the screen with the sender's name */
export function Reactions({ items }: { items: Reaction[] }) {
  const now = useNow(400);
  const live = items.filter((r) => now - r.at < (r.text ? MESSAGE_MS : EMOJI_MS) + (r.typed ? TYPED_MORE_MS : 0));
  return (
    <div className="reactions" aria-hidden>
      {live.map((r) => (
        <div
          key={r.key}
          className={cx('reaction', r.text && 'message', r.typed && 'typed')}
          // messages are wider, so they start nearer the middle
          style={{ left: r.text ? `${32 + ((r.key * 23) % 36)}%` : `${14 + ((r.key * 37) % 72)}%` }}
        >
          {r.typed ? (
            // a long line: two rows at most, then "…"
            <b className="float-msg" data-no-translate>
              <i className="typed-line">{r.text}</i>
            </b>
          ) : r.text ? (
            <b className="float-msg">{r.text}</b>
          ) : (
            <span>{r.emoji}</span>
          )}
          <small>{r.who}</small>
        </div>
      ))}
    </div>
  );
}
