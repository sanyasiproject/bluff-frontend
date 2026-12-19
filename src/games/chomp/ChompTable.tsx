// Chomp table: the chocolate bar in the middle, players on the rails in turn order; tap a square to see the bite, tap again or Eat
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-chomp.css';
import '../../styles/land-chomp-ui.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { ChompView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { ChompBar, poisonOnly, Skull } from './ChompBar';
import { chompSfx } from './sounds';

export function ChompTable(props: TableProps) {
  const hv = props.view.plugged?.kind === 'chomp' ? props.view.plugged.chomp : null;
  if (!hv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Unwrapping the bar…</p>
      </main>
    );
  }
  return <ChompInner {...props} hv={hv} />;
}

/** who eats after whom, from the player whose turn it is (leavers skipped) */
export function upNext(seats: string[], turnId: string | null, gone: string[]): string[] {
  const at = seats.indexOf(turnId ?? '');
  if (at < 0) return [];
  return [...seats.slice(at), ...seats.slice(0, at)].filter((id) => !gone.includes(id));
}

function ChompInner({ view, actions, bubbles, auth, notes = [], hv }: TableProps & { hv: ChompView }) {
  const order = useSeatOrder(view, hv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const lone = poisonOnly(hv.widths);
  const myTurn = playing && hv.turnId === view.meId && !!me && !hv.over;
  const live = myTurn && !busy && !lone;
  const leftIds = view.leftPlayers.map((p) => p.id);
  const people = [...view.players, ...view.leftPlayers];
  const poisoned = hv.over && !!hv.loser && hv.widths[0] === 0 && hv.last?.row === 0 && hv.last?.col === 0;
  const left = hv.widths.reduce((a, b) => a + b, 0);
  const queue = upNext(hv.seats, hv.turnId, leftIds);

  // each bite crunches; my bite made for me says so
  const seen = useRef(hv.last?.seq ?? 0);
  useEffect(() => {
    const last = hv.last;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    if (last.row === 0 && last.col === 0) return;
    chompSfx.bite(last.eaten);
    if (last.auto && last.playerId === view.meId) actions.toast("⏰ Time's up: a bite was taken for you");
  }, [hv.last?.seq]);

  // only the poison left: the one to move has to eat it
  useEffect(() => {
    if (!lone || hv.over || !hv.turnId) return;
    chompSfx.warn();
    if (hv.turnId === view.meId) show({ text: 'Only the poison is left ☠️', sub: 'You have to eat it', tone: 'red' }, 250, 1100);
    else show({ text: `${name(hv.turnId)} has to eat the poison ☠️`, tone: 'info' }, 250, 1100);
  }, [lone, hv.turnId]);

  useEffect(() => {
    if (!myTurn || lone) return;
    sfx.turn();
    show({ text: 'Your turn', sub: 'Take a bite, but not the poison', tone: 'good' }, 700, 1200);
  }, [myTurn]);

  // the poison moment: a boom, the bar shakes, then who kept clear
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped || !hv.loser) return;
    const iLost = hv.loser === view.meId;
    if (poisoned) {
      chompSfx.poison();
      if (iLost) navigator.vibrate?.([60, 40, 90]);
      setShake(true);
      tm.later(() => setShake(false), 700);
      show({ text: iLost ? 'You ate the poison ☠️' : `${name(hv.loser)} ate the poison ☠️`, tone: 'red' }, 150, 1400);
    }
    const won = order.filter((id) => hv.places[id] === 1);
    if (won.includes(view.meId)) {
      tm.later(() => chompSfx.win(), 1500);
      tm.later(() => confettiAt(document.querySelector(`[data-chp-seat="${view.meId}"]`) ?? stageRef.current, { count: 60, spread: 1.1 }), 1600);
      tm.later(() => show({ text: won.length > 1 ? 'You kept clear! 🍫' : 'You win! 🍫', tone: 'gold' }, 0, 1500), 1650);
    }
  }, [view.phase]);

  const eat = async (row: number, col: number) => {
    if (!live) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'chomp', move: { type: 'eat', row, col } });
    setBusy(false);
  };
  const nope = (poison: boolean) => {
    chompSfx.nope();
    if (poison) actions.toast('The poison goes last');
  };

  let status = '';
  if (playing && hv.turnId && !hv.over) {
    if (lone) status = hv.turnId === view.meId ? 'Only the poison is left…' : `${name(hv.turnId)} has to eat the poison`;
    else status = myTurn ? 'Your turn: tap a square to bite' : `${name(hv.turnId)} is taking a bite`;
  }
  const info = (
    <p className="chp-info">
      {`🍫 ${left} ${left === 1 ? 'square' : 'squares'} to go`}
      {hv.last && hv.last.eaten > 0 && !poisoned && (
        <>
          {' · '}
          <i data-no-translate style={{ '--lc': colorOf(hv.last.playerId) } as CSSProperties}>
            {name(hv.last.playerId)}
          </i>
          {hv.last.eaten === 1 ? ' ate 1' : ` ate ${hv.last.eaten}`}
        </>
      )}
    </p>
  );
  const infoMine = me && (
    <div className="cnr-info">
      <p className="tinfo-counts">
        <span>{`🍫 ${left} squares left on a ${hv.rows} × ${hv.cols} bar`}</span>
        <span>{`🔁 ${hv.moves} bites so far`}</span>
      </p>
    </div>
  );
  const tips = ['A bite takes its square and everything right of and below it', 'Leave the poison alone for someone else', 'Two equal arms round the poison are hard to beat', 'With more players, watch who eats after you'];
  const placeOf = (id: string) => hv.places[id] ?? (id === hv.loser ? order.length : 1);
  const overLine = (id: string) => (leftIds.includes(id) ? 'Left the game' : id === hv.loser ? 'Ate the poison' : 'Kept clear of the poison');

  return (
    <main className={cx('table lu-table pt-table pr-wide chp-table', myTurn && 'pt-my-turn')} style={{ '--turn-col': hv.turnId ? colorOf(hv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room chp-room" aria-hidden />
      <div className={cx('lu-stage pt-stage chp-stage', shake && 'chp-shake')}>
        <div ref={stageRef} className="lu-plane pt-plane chp-plane">
          <ChompBar
            rows={hv.rows}
            cols={hv.cols}
            widths={hv.widths}
            last={hv.last}
            lastColor={hv.last ? colorOf(hv.last.playerId) : undefined}
            live={live}
            myColor={colorOf(view.meId)}
            poisoned={poisoned}
            onEat={(r, c) => void eat(r, c)}
            onNope={nope}
            onPick={chompSfx.pick}
            info={info}
          />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = leftIds.includes(id);
          const turn = playing && id === hv.turnId && !hv.over;
          const at = queue.indexOf(id);
          const place = hv.over ? hv.places[id] : undefined;
          const loser = hv.over && id === hv.loser && !out;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={turn}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={<span data-chp-seat={id}>{loser ? <Skull className="chp-chip-skull" /> : place ? (MEDALS[place - 1] ?? place) : out ? '👋' : <i className="chp-chip-sq" aria-hidden />}</span>}
                bigKey={loser ? 'x' : place ? `p${place}` : 'sq'}
                label={loser ? 'ate the poison' : place ? 'kept clear' : out ? 'left' : at === 0 ? 'eating' : at === 1 ? 'next' : 'waiting'}
                turnText="Biting"
                myTurnText="Bite!"
                skin={cx('chp-seat', loser && 'loser')}
                chip
              />
            ),
          };
        })}
      />
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={myTurn}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="You leave the bar and finish last"
        kickWhat="They leave the bar"
        watchNote="👀 Watching · you'll play next game"
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && <p className="chp-recap">{`🍫 ${hv.rows * hv.cols} squares · ${hv.moves} bites`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
