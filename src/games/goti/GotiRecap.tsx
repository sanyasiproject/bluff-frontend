// Goti Kood's end recap under the podium: the style and length, how it ended, each side's captures, gotis and kings left
import type { GotiEnd, GotiSide, GotiView } from '../../types';
import { GotiChip, GotiTray } from './GotiArt';
import type { GotiLooks } from './designs';
import { countOf, isKing, SIDE_NAMES, sideOf, STYLE_NAMES } from './lib';

/** how the game ended, in one line */
export const END_LINE: Record<GotiEnd, string> = {
  nomoves: '🚫 No moves left',
  resign: '🏳️ Resigned',
  agreed: '🤝 Draw agreed',
  repetition: '🔁 Same position three times: a draw',
  quiet: '⏳ Too many moves with no capture: a draw',
  left: '🚪 The other player left',
};

export function GotiRecap({ gv, looks }: { gv: GotiView; looks: GotiLooks }) {
  const kings = (s: GotiSide) => gv.cells.filter((p) => sideOf(p) === s && isKing(p)).length;
  const winSide = gv.winner ? (gv.winner === gv.black ? 'b' : 'w') : null;
  return (
    <div className="gt-recap">
      <p className="gt-recap-line">
        <span>{`🏁 ${STYLE_NAMES[gv.style]} · ${gv.moves} moves`}</span>
        {gv.end && <span>{END_LINE[gv.end]}</span>}
      </p>
      <div className="gt-recap-sides">
        {(['w', 'b'] as GotiSide[]).map((s) => (
          <div key={s} className={winSide === s ? 'gt-recap-side won' : 'gt-recap-side'}>
            <span className="gt-recap-who">
              <GotiChip side={s} look={looks[s]} />
              <b>{SIDE_NAMES[s]}</b>
            </span>
            <GotiTray side={s === 'w' ? 'b' : 'w'} n={gv.taken[s]} max={8} look={looks[s === 'w' ? 'b' : 'w']} />
            <small>{`${countOf(gv.cells, s)} left · 👑 ${kings(s)}`}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
