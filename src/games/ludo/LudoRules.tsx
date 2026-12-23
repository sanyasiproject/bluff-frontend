// Ludo's rules in short lines, for the lobby's Help, the Rules page and the lesson
import { DICE_UI } from '../../fun/diceText';
import { useExtraCost } from '../../fun/prices';
import { gameOpt, LUDO_POINTS, LUDO_QUICK_HOME, type GameConfig, type LudoMode } from '../../types';

export function ludoRuleLines(config?: GameConfig): string[] {
  const mode = config ? gameOpt<LudoMode>(config, 'mode') : null;
  const lines = [
    'Roll the dice on your turn and move one goti that many squares round the board, then up your own coloured lane to home in the middle.',
    'A 6 brings a goti out of its base onto your start square.',
    'Land on someone else\'s goti and it goes back to their base. Stars and the coloured start squares are safe: nobody can be knocked off there.',
    // with two dice their own part says it (a 6 alone gives no extra roll there)
    ...(config && gameOpt<boolean>(config, 'twoDice') ? [] : ['A 6, a kill or a goti reaching home gives you another roll. Three 6s in a row: your turn is lost.']),
    'You need the exact number to reach home. No move possible? Your turn passes; with only one move, it is made for you.',
  ];
  if (!mode || mode === 'classic') lines.push('Classic: get all 4 gotis home. The game goes on until one player is left for the places.');
  if (!mode || mode === 'quick') lines.push(`Quick: gotis start out of base, and the first to get ${LUDO_QUICK_HOME} home wins.`);
  if (!mode || mode === 'timed')
    lines.push(
      `Timed${config ? ` (${gameOpt<number>(config, 'time')} min)` : ''}: most points when time runs out. ${LUDO_POINTS.step} a square, ${LUDO_POINTS.kill} a kill, ${LUDO_POINTS.home} a goti home; a goti knocked off loses its squares.`,
    );
  if (!mode || mode === 'master') lines.push('Master: your lane to home stays shut 🔒 until you make your first kill.');
  if (!config || gameOpt<boolean>(config, 'joda'))
    lines.push(
      "Joda (host option): two or more gotis of one colour on one square make a joda. A single goti that lands on it can't cut it and just shares the square: that is not a kill, so no extra roll.",
      "Gotis can still move past a joda. It ends as soon as one of its gotis moves away. Your goti and your partner's goti together are not a joda.",
    );
  if (!config || config.teams) lines.push('2 vs 2: partners sit opposite. Once your gotis are home you roll and move for your partner; the team wins together.');
  return lines;
}

export function LudoRules({ config }: { config?: GameConfig }) {
  const onSale = useExtraCost('twoDice').price > 0;
  const two = config ? gameOpt<boolean>(config, 'twoDice') : onSale;
  return (
    <>
      <ul>
        {ludoRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {two && (
        <>
          <p className="label">{DICE_UI.rulesTitle}</p>
          <ul>
            {DICE_UI.rules.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
