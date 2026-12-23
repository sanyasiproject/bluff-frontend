// Two dice side by side in the dock: one tap rolls both, then a tap on a die picks the one to move with
import '../../styles/land-ludo-two.css';
import { cx } from '../../lib/cards';
import { DICE_UI } from '../../fun/diceText';
import type { LudoTwoDice } from '../../types';
import { Dice } from './Dice';
import type { Die } from './diceTurn';

interface Props {
  two: LudoTwoDice;
  /** this turn's roll is done, so the dice show what's used and what's stuck */
  rolled: boolean;
  /** the last two numbers rolled, kept until the next roll */
  shown: [number, number] | null;
  rollSeq: number;
  skin: string;
  live: boolean;
  rolling: boolean;
  onRoll: () => void;
  /** the die my next tap uses (null: not my choice now) */
  inHand: Die | null;
  /** dice just sent with a move: they already look used */
  sent: [boolean, boolean];
  /** picks a die; only while there is something to pick */
  onDie?: (die: Die) => void;
  label?: string;
}

export function TwoDice({ two, rolled, shown, rollSeq, skin, live, rolling, onRoll, inHand, sent, onDie, label }: Props) {
  return (
    <div className={cx('lu-two', live && 'live')}>
      {([0, 1] as const).map((d) => {
        const n = shown?.[d] ?? null;
        const used = rolled && (two.used[d] || sent[d]);
        const stuck = rolled && !used && two.movable[d].length === 0;
        return (
          <span key={d} className={cx('lu-two-die', used && 'used', stuck && 'stuck', inHand === d && 'on', !two.dice && 'old')}>
            <Dice
              value={n}
              rollSeq={rollSeq}
              skin={skin}
              live={live}
              rolling={rolling}
              onRoll={onRoll}
              name={n ? DICE_UI.die(n) : undefined}
              note={used ? DICE_UI.used : stuck ? DICE_UI.cant : undefined}
              on={inHand === d}
              onTap={onDie && !used && !stuck ? () => onDie(d) : undefined}
            />
            {(used || stuck) && (
              <i className="lu-two-mark" aria-hidden>
                {used ? '✓' : '✕'}
              </i>
            )}
          </span>
        );
      })}
      {/* the words under the dice roll them too */}
      {label && (
        <span className="lu-dice-label" onClick={onRoll}>
          {label}
        </span>
      )}
    </div>
  );
}
