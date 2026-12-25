// Lobby settings for registry games, drawn from the game's catalog options
import { BotLevelPicker, Choice, SettingRow, StakePicker, type LobbyTab } from '../components/LobbySettings';
import { feeParts, stakeLimit } from '../coins/prices';
import { paidTag, pickedNote } from '../fun/diceText';
import { serverNow } from '../fun/kit';
import { freeChoices, paidChoice, roomChoices } from '../fun/prices';
import { cx } from '../lib/cards';
import { useSettings } from '../lib/settings';
import { useNow } from '../lib/useNow';
import { botStakeCap, gameInfo, gameOpt, type GameConfig, type GameOptionSpec, type RoomView } from '../types';
import { ChessSettingsLazy } from './chess/lazy';
import { mindPlayers } from './mindPlayers';
import { PLUGGED } from './registry';

type Val = string | number | boolean;

/** an option is shown while its `when` option has that value */
const visible = (config: GameConfig, o: GameOptionSpec) => !o.when || gameOpt(config, o.when.id) === o.when.value;

/** the chosen options in a few words, for summaries and the felt sign */
export function pluggedSummary(view: RoomView): string[] {
  const c = view.config;
  const info = gameInfo(c.game);
  const out: string[] = [];
  for (const o of info.options) {
    if (!visible(c, o)) continue;
    if (c.game === 'chess' && o.id === 'level' && !view.players.some((p) => p.bot)) continue;
    const v = gameOpt<Val>(c, o.id);
    const choice = o.choices.find((ch) => ch.value === v);
    // a setting with a paid choice shows only when that is picked, and comes first: everyone must see it
    if (o.choices.some((ch) => ch.extra)) {
      if (choice?.extra && !view.cupMatch) out.unshift(`🎲 ${choice.label}`);
      continue;
    }
    if (choice) out.push(o.id === 'mode' ? `🎮 ${choice.label}` : o.id === 'time' ? `⏱ ${choice.label}` : o.id === 'rounds' ? `🔁 ${choice.label}` : /^(On|Off)$/.test(choice.label) ? `${o.label} ${choice.label.toLowerCase()}` : choice.label);
  }
  if (c.teams && info.teams) out.push('👥 2 vs 2');
  if (view.players.some((p) => p.bot)) out.push('🤖 Bots');
  return out;
}

interface Props {
  view: RoomView;
  land: boolean;
  show: (t: LobbyTab) => boolean;
  coinsOn: boolean;
  set: (patch: Partial<GameConfig>) => void;
  /** false for the co-host: no bot level or stake, and no change to them */
  isHost?: boolean;
}

/** host: the registry game's settings (bots, stakes, its own options, teams) */
export function PluggedSettings({ view, land, show, coinsOn, set, isHost = true }: Props) {
  const c = view.config;
  const settings = useSettings();
  const info = gameInfo(c.game);
  const bots = view.players.filter((p) => p.bot);
  // cup matches never offer a paid choice
  const choicesOf = (o: GameOptionSpec) => (view.cupMatch ? freeChoices(o) : roomChoices(settings, o, gameOpt<Val>(c, o.id)));
  // a weaker bot (chess level) brings the stake down to what it allows
  const capped = (next: GameConfig): Partial<GameConfig> => (isHost && bots.length > 0 && next.stake > botStakeCap(next) ? { stake: botStakeCap(next) } : {});
  const pick = (id: string, value: Val) => {
    // only the option tapped: the lobby adds it to the taps still on their way
    set({ opts: { [id]: value }, ...capped({ ...c, opts: { ...(c.opts ?? {}), [id]: value } }) });
  };
  return (
    <section className="panel">
      {!land && <h2 className="section-title">Game settings</h2>}
      {isHost && bots.length > 0 && show('stakes') && c.game !== 'chess' && <BotLevelPicker value={c.botLevel ?? 'expert'} fee={view.fee} onPick={(level) => set({ botLevel: level, ...capped({ ...c, botLevel: level }) })} />}
      {isHost && coinsOn && show('stakes') && (
        <StakePicker stake={c.stake} players={view.players.length} config={c} bots={bots.length > 0} isHost limit={stakeLimit(view)} fee={view.fee} give={view.give} onPick={(n) => set({ stake: n })} />
      )}
      {show('game') && c.game === 'chess' && <ChessSettingsLazy view={view} pick={pick} />}
      {show('game') &&
        c.game !== 'chess' &&
        info.options
          .filter((o) => visible(c, o) && choicesOf(o).length > 1)
          .map((o) => {
            const v = gameOpt<Val>(c, o.id);
            if (choicesOf(o).some((ch) => ch.extra)) return <PaidRow key={o.id} view={view} o={o} onPick={(nv) => pick(o.id, nv)} />;
            const hint = o.choices.find((ch) => ch.value === v)?.hint ?? o.hint ?? '';
            return (
              <div key={o.id} className="setting-row stacked">
                <div className="grow">
                  <b>{o.label}</b>
                  <span>{hint}</span>
                </div>
                <Choice<Val> value={v} options={o.choices.map((ch): [Val, string] => [ch.value, ch.label])} onPick={(nv) => pick(o.id, nv)} />
              </div>
            );
          })}
      {show('game') && info.teams && (
        <SettingRow title="👥 Teams" desc={mindPlayers(c.game) ?? '2 vs 2 with exactly 4: partners sit opposite and win together'}>
          <Choice value={c.teams} options={[[false, 'Off'], [true, '2 vs 2']]} onPick={(on) => set({ teams: on })} />
        </SettingRow>
      )}
    </section>
  );
}

/** host: a setting with a choice that costs each player coins and opens on its days only (Ludo's Dice) */
function PaidRow({ view, o, onPick }: { view: RoomView; o: GameOptionSpec; onPick: (v: Val) => void }) {
  const settings = useSettings();
  // the days change at midnight in India
  useNow(60_000);
  const now = serverNow();
  const v = gameOpt<Val>(view.config, o.id);
  const choices = roomChoices(settings, o, v);
  const picked = choices.find((ch) => ch.value === v);
  const paid = settings && picked ? paidChoice(settings, picked, now) : null;
  const note = paid && pickedNote(paid, feeParts(view, settings));
  return (
    <div className="setting-row stacked">
      <div className="grow">
        <b>{o.label}</b>
      </div>
      <div className="seg" role="group" aria-label={o.label}>
        {choices.map((ch) => {
          const on = ch.value === v;
          const p = paidChoice(settings, ch, now);
          const tag = p && paidTag(p);
          return (
            <button key={String(ch.value)} type="button" className={cx('option', on && 'on')} aria-pressed={on} disabled={!!p?.closed && !on} style={p?.closed && !on ? { opacity: 0.75 } : undefined} onClick={() => !on && onPick(ch.value)}>
              <b>{ch.label}</b>
              {ch.hint && <span>{ch.hint}</span>}
              {tag && <small className="option-price">{tag}</small>}
            </button>
          );
        })}
      </div>
      {note && (
        <p className="small" role={note.warn ? 'alert' : undefined} style={{ margin: 0, color: note.warn ? '#ff9a9d' : 'var(--gold)', fontWeight: 700 }}>
          {note.text}
        </p>
      )}
    </div>
  );
}

/** the lobby's How to play box for a registry game */
export function PluggedHelp({ view }: { view: RoomView }) {
  const entry = PLUGGED[view.config.game as keyof typeof PLUGGED];
  const Rules = entry?.Rules;
  return Rules ? <Rules config={view.config} /> : <p className="muted small">{gameInfo(view.config.game).tagline}</p>;
}
