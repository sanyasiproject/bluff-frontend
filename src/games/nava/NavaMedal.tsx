// The phase medallion in the board's heart: Place, Slide, Fly, Take, then the result
import { cx } from '../../lib/cards';

export type MedalKind = 'place' | 'slide' | 'fly' | 'take' | 'win' | 'draw';

const LABEL: Record<MedalKind, string> = { place: 'Place', slide: 'Slide', fly: 'Fly', take: 'Take', win: 'Won', draw: 'Draw' };

/** a small line icon for each phase, drawn in a 24 box */
function Icon({ kind }: { kind: MedalKind }) {
  switch (kind) {
    case 'place':
      return (
        <>
          <path d="M12 2v9M8 7l4 4 4-4" />
          <ellipse cx="12" cy="17.5" rx="7" ry="3.5" className="fill" />
        </>
      );
    case 'slide':
      return <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />;
    case 'fly':
      return <path d="M2 13l20-8-6 15-4-6zM12 14l10-9" />;
    case 'take':
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
        </>
      );
    case 'win':
      return <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" />;
    default:
      return <path d="M4 12h6l2-2 2 2h6M7 9l-3 3 3 3M17 9l3 3-3 3" />;
  }
}

export function NavaMedal({ kind, count, who }: { kind: MedalKind; count?: number; who?: string }) {
  return (
    <div key={kind} className={cx('nv-medal', `m-${kind}`)} aria-live="polite">
      <svg viewBox="0 0 24 24" aria-hidden>
        <Icon kind={kind} />
      </svg>
      <b>{kind === 'win' && who ? who : LABEL[kind]}</b>
      {count !== undefined && <i className="nv-medal-n">{`×${count}`}</i>}
    </div>
  );
}
