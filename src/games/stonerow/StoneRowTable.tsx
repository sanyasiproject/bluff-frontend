// Row of Piles table: the piles in the middle with the take bracket, players on the rails with their totals; pick how many, then Take
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-coinrow-coin.css';
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-stonerow.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { gameOpt, type StoneRowView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat, ShareBar } from '../turnkit/RailSeat';
import { useLagged } from '../coinrow/coinArt';
import { coinSfx } from '../coinrow/sounds';
import { PileRow } from './PileRow';

export function StoneRowTable(props: TableProps) {
  const sv = props.view.plugged?.kind === 'stonerow' ? props.view.plugged.stonerow : null;
  if (!sv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Stacking the piles…</p>
      </main>
    );
  }
  return <StoneRowInner {...props} sv={sv} />;
}

function StoneRowInner({ view, actions, bubbles, auth, notes = [], sv }: TableProps & { sv: StoneRowView }) {
  const order = useSeatOrder(view, sv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [gain, setGain] = useState<{ key: number; id: string; n: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const max = gameOpt<string>(view.config, 'values') === 'big' ? 20 : 9;
  const myTurn = playing && sv.turnId === view.meId && !!me && !sv.over;
  const live = myTurn && !busy;
  const leftIds = view.leftPlayers.map((p) => p.id);
  const people = [...view.players, ...view.leftPlayers];
  const seq = sv.last?.seq ?? 0;
  const shown = useLagged(sv.totals, seq, 850);
  const onRow = sv.row.reduce((a, b) => a + b, 0);
  const grand = onRow + Object.values(sv.totals).reduce((a, b) => a + b, 0);
  const limit = Math.min(sv.maxTake, sv.row.length);

  // each take: clinks into the tray, a "+n" on the taker's card; a raised limit gets a word
  const seen = useRef(seq);
  const seenM = useRef(sv.m);
  useEffect(() => {
    const last = sv.last;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    const n = last.values.reduce((a, b) => a + b, 0);
    coinSfx.take(last.count);
    tm.later(() => setGain({ key: last.seq, id: last.playerId, n }), 800);
    tm.later(() => setGain((g) => (g?.key === last.seq ? null : g)), 2500);
    if (sv.m > seenM.current && !sv.over) show({ text: `Limit is now ${Math.min(2 * sv.m, sv.row.length)} piles 📈`, sub: `${name(last.playerId)} took ${last.count}`, tone: 'info' }, 1100, 1600);
    seenM.current = sv.m;
    if (last.auto && last.playerId === view.meId) actions.toast("⏰ Time's up: piles were taken for you");
  }, [seq]);

  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    show({ text: 'Your turn', sub: limit === 1 ? 'Take the first pile' : `Take the first 1 to ${limit} piles`, tone: 'good' }, 1000, 1200);
  }, [myTurn]);

  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const won = order.filter((id) => sv.places[id] === 1);
    if (!won.length) return;
    const iWon = won.includes(view.meId);
    tm.later(() => coinSfx.win(), 900);
    if (iWon) tm.later(() => confettiAt(document.querySelector(`[data-rc-seat="${view.meId}"]`) ?? stageRef.current, { count: 70, spread: 1.1 }), 1000);
    const total = sv.totals[won[0]] ?? 0;
    const text = iWon ? (won.length > 1 ? `You share the win on ${total} 🤝` : `You win with ${total} coins! 💰`) : won.length > 1 ? `Tie on ${total} coins 🤝` : `${name(won[0])} wins with ${total} coins`;
    show({ text, tone: iWon ? 'gold' : 'info' }, 1000, 1800);
  }, [view.phase]);

  const take = async (count: number) => {
    if (!live) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'stonerow', move: { type: 'take', count } });
    setBusy(false);
  };

  let status = '';
  if (playing && sv.turnId && !sv.over) status = myTurn ? (limit === 1 ? 'Your turn: take the first pile' : `Your turn: take 1 to ${limit} piles`) : `${name(sv.turnId)} is choosing`;
  const info = (
    <p className="stn-info">
      {`🪙 ${onRow} left in ${sv.row.length} ${sv.row.length === 1 ? 'pile' : 'piles'}`}
      {sv.last && (
        <>
          {' · '}
          <i data-no-translate style={{ '--lc': colorOf(sv.last.playerId) } as CSSProperties}>
            {name(sv.last.playerId)}
          </i>
          {` +${sv.last.values.reduce((a, b) => a + b, 0)}`}
        </>
      )}
    </p>
  );
  const infoMine = me && (
    <div className="cnr-info">
      <p className="tinfo-counts">
        <span>{`🪨 ${sv.row.length} piles left, worth ${onRow}`}</span>
        <span>{`📈 Biggest take so far: ${sv.m}`}</span>
        <span>{`💰 Your total: ${sv.totals[view.meId] ?? 0}`}</span>
      </p>
    </div>
  );
  const tips = ['A big take doubles the next limit', 'Take a little when a big pile is just out of reach', 'Count what the next player could reach after your take', 'The most coins wins, not the most piles'];
  const placeOf = (id: string) => sv.places[id] ?? order.length;
  const overLine = (id: string) => (leftIds.includes(id) ? 'Left the game' : `${sv.totals[id] ?? 0} coins`);
  const lead = Math.max(0, ...order.map((id) => sv.totals[id] ?? 0));

  return (
    <main className={cx('table lu-table pt-table pr-wide stn-table', myTurn && 'pt-my-turn')} style={{ '--turn-col': sv.turnId ? colorOf(sv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room stn-room" aria-hidden />
      <div className="lu-stage pt-stage stn-stage">
        <div ref={stageRef} className="lu-plane pt-plane stn-plane">
          <PileRow row={sv.row} max={max} maxTake={sv.maxTake} m={sv.m} last={sv.last} live={live} turnColor={sv.turnId ? colorOf(sv.turnId) : '#ffd54f'} myColor={colorOf(view.meId)} onTake={(x) => void take(x)} onPick={coinSfx.pick} info={info} />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = leftIds.includes(id);
          const total = shown[id] ?? 0;
          const turn = playing && id === sv.turnId && !sv.over;
          const place = sv.over ? sv.places[id] : undefined;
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
                big={<span data-rc-seat={id}>{place ? (MEDALS[place - 1] ?? total) : total}</span>}
                bigKey={place ? `p${place}` : total}
                label={place ? `${total} coins` : 'coins'}
                turnText="Choosing"
                myTurnText="Take!"
                skin={cx('cnr-seat', total > 0 && total === lead && 'lead')}
                chip
              >
                {gain?.id === id && <span key={gain.key} className="cnr-gain">{`+${gain.n}`}</span>}
                {out && <span className="cnr-row out">👋 Left</span>}
              </RailSeat>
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
        leaveWhat="Your coins stay counted but you finish last"
        kickWhat="They finish last"
        watchNote="👀 Watching · you'll play next game"
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && grand > 0 && (
                <div className="cnr-recap">
                  <ShareBar parts={order.map((id) => ({ id, n: sv.totals[id] ?? 0, color: colorOf(id) }))} total={grand} label="Coins taken by each player" />
                  <p>{`💰 ${grand} coins in the piles · ${sv.moves} takes · biggest take ${sv.m}`}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
