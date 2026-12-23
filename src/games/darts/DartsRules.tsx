// Darts rules in short lines, for the lobby's Help, the Rules page and the rules sheet (darts a turn from the lobby option)
import { OFFER_UI } from '../../fun/offerText';
import { useExtraCost } from '../../fun/prices';
import { useOfflinePlay } from '../../offline/context';
import { gameOpt, type GameConfig } from '../../types';

/** "One dart a turn." / "2 darts a turn." / the host's choice when the room isn't known */
const turnLine = (n: number | null) => (n === null ? '1, 2 or 3 darts a turn (the host picks).' : n === 1 ? 'One dart a turn.' : `${n} darts a turn.`);

export function dartsRuleLines(config?: GameConfig): string[] {
  const mine = config?.game === 'darts';
  const start = mine ? gameOpt<number>(config, 'start') : null;
  const darts = mine ? gameOpt<number>(config, 'darts') : null;
  return [
    `2 to 4 players. Everyone starts on ${start ?? '301 or 501 (host picks)'} and counts down to exactly 0.`,
    turnLine(darts),
    'A line sweeps up and down: tap to stop it. Then a line sweeps left and right: tap again and the dart flies to where they cross.',
    'The thin outer ring scores double, the inner ring treble; the green bull ring is 25 and the red bull 50.',
    "Go below 0 and it's a bust: that turn's darts don't count and the turn ends.",
    'Land exactly on 0 to finish. The round is always played to the end, so everyone gets the same number of turns.',
    'Two or more hit 0 in the same round? A bull-off: one dart each at the centre, closest wins; an exact tie throws again.',
    'Play goes on for the places until one player is left.',
  ];
}

export function DartsRules({ config }: { config?: GameConfig }) {
  const price = useExtraCost('rethrow').price;
  const offline = useOfflinePlay() !== null;
  return (
    <ul>
      {dartsRuleLines(config).map((l) => (
        <li key={l}>{l}</li>
      ))}
      {price > 0 && !offline && <li>{`${OFFER_UI.rules.rethrow}.`}</li>}
    </ul>
  );
}
