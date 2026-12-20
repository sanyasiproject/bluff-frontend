// Sikka Line recap beside the podium: the final stand with the line struck through, and how the game ended
import { PARTY_COLORS_8, type SikkaView } from '../../types';
import type { CoinLook } from './designs';
import { MiniStand } from './SikkaArt';

/** which way a made line runs, from its first two cells */
export function lineWay(win: readonly number[], cols: number): 'across' | 'down' | 'diagonally' {
  const d = Math.abs(win[1] - win[0]);
  return d === 1 ? 'across' : d === cols ? 'down' : 'diagonally';
}

export function SikkaRecap({ sv, names, looks }: { sv: SikkaView; names: (ids: string[]) => string; looks?: readonly (CoinLook | undefined)[] }) {
  const lined = sv.win && sv.win.length > 1 && sv.winners.length > 0;
  return (
    <div className="sk-recap">
      <MiniStand id="skend" cols={sv.cols} rows={sv.rows} cells={sv.cells} palette={PARTY_COLORS_8} looks={looks} win={sv.win} label="The final board" />
      <ul>
        {lined ? (
          <li>
            {'🏆 '}
            <b data-no-translate>{names(sv.winners)}</b> {`lined up ${sv.win!.length} ${lineWay(sv.win!, sv.cols)}`}
          </li>
        ) : sv.draw ? (
          <li>🤝 The board filled up: a draw</li>
        ) : sv.winners.length > 0 ? (
          <li>
            {'🏆 Longest line: '}
            <b data-no-translate>{names(sv.winners)}</b>
          </li>
        ) : null}
        <li>{`🪙 ${sv.moves} coins on a ${sv.cols} × ${sv.rows} board`}</li>
      </ul>
    </div>
  );
}
