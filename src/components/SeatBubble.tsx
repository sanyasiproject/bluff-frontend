// What someone says, by their seat. Drawn on top of the page, not inside the seat, so no board, column or neighbour can cut it off or cover it
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../lib/cards';
import type { ChatBubble } from '../useBluff';

/** tables with the players in columns: it opens beside the seat, towards the board; everywhere else under it */
const OPENS_RIGHT = '.pr-left, .hd-seats, .mz-seats, .hw-seats, .rb-seats, .kz-seats, .bn-seats, .jm-seats';
const OPENS_LEFT = '.pr-right';
/** px kept free at the edges of the screen */
const EDGE = 4;
/** how often it looks where the seat is now (ms) */
const FOLLOW_MS = 200;

type Spot = { left: number; top: number; arrow: number | null; up: boolean };

const within = (n: number, min: number, max: number) => Math.round(Math.max(min, Math.min(n, max)));

/** where the bubble (w × h) goes for a seat: always on the screen, above the seat when there's no room under it */
function spotOf(seat: Element, w: number, h: number): Spot | null {
  const at = seat.getBoundingClientRect();
  if (!at.width) return null;
  const { clientWidth, clientHeight } = document.documentElement;
  const mid = at.left + at.width / 2;
  const right = !!seat.closest(OPENS_RIGHT);
  const beside = right || !!seat.closest(OPENS_LEFT);
  const up = !beside && at.bottom + 8 + h > clientHeight - EDGE;
  const left = within(!beside ? mid - w / 2 : right ? at.right + 14 : at.left - 14 - w, EDGE, clientWidth - EDGE - w);
  const top = within(beside ? at.top + (at.height - h) / 2 : up ? at.top - 8 - h : at.bottom + 8, EDGE, clientHeight - EDGE - h);
  return { left, top, up, arrow: beside ? null : within(mid - left, 12, w - 12) };
}

export function SeatBubble({ bubble }: { bubble: ChatBubble }) {
  const mark = useRef<HTMLElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const seat = mark.current?.parentElement;
      const el = box.current;
      if (!seat || !el) return;
      const next = spotOf(seat, el.offsetWidth, el.offsetHeight);
      setSpot((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    place();
    const follow = setInterval(place, FOLLOW_MS);
    return () => clearInterval(follow);
  }, []);
  const style = (spot ? { left: spot.left, top: spot.top, ...(spot.arrow !== null && { '--arrow': `${spot.arrow}px` }) } : { visibility: 'hidden' }) as CSSProperties;
  return (
    <>
      <i ref={mark} hidden />
      {createPortal(
        <span ref={box} className={cx('seat-bubble on-top', bubble.typed && 'typed', spot?.up && 'up', spot?.arrow === null && 'beside')} style={style} data-no-translate>
          {bubble.typed ? <i className="typed-line">{bubble.text}</i> : bubble.text}
        </span>,
        document.body,
      )}
    </>
  );
}
