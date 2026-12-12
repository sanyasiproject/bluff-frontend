// Navakankari game-over recap beside the podium: the final board, each side's gotis left and taken, moves and how it ended
import '../../styles/land-nava-rules.css';
import type { NavaEnd, NavaView } from '../../types';
import { NavaChip } from './NavaArt';
import { MiniBoard } from './NavaPics';
import { SEAT_NAMES } from './lib';

/** how the game ended, in one line */
const END_LINE: Record<NavaEnd, string> = {
  two: '⭕ Down to 2 gotis',
  blocked: '🚫 No moves left',
  quiet: '⏳ 50 moves with no goti taken',
  repetition: '🔁 Same position three times',
  resign: '🏳️ Resigned',
  left: '🚪 The other player left',
};

export function NavaRecap({ nv, name, looks }: { nv: NavaView; name: (id: string) => string; looks: readonly string[] }) {
  const left = (id: string) => (nv.onBoard[id] ?? 0) + (nv.inHand[id] ?? 0);
  return (
    <div className="nv-recap">
      <MiniBoard gotis={nv.cells} looks={looks} className="nv-recap-board" />
      <div className="nv-recap-side">
        <p className="label">⭕ Game recap</p>
        <ul>
          {nv.seats.map((id, s) => (
            <li key={id} className={nv.winner === id ? 'won' : undefined}>
              <NavaChip seat={s} look={looks[s]} />
              <b data-no-translate>{name(id)}</b>
              <span>{`${SEAT_NAMES[s]} · ${left(id)} left · took ${nv.taken[id] ?? 0}`}</span>
            </li>
          ))}
        </ul>
        <p className="nv-recap-line">{`${nv.moves} moves`}</p>
        {nv.end && <p className="nv-recap-line">{END_LINE[nv.end]}</p>}
      </div>
    </div>
  );
}
