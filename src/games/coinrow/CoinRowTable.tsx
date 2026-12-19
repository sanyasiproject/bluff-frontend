// Coins in a Row table: the coin arch in the middle, players on the rails with their totals; tap an end coin, tap again or Take
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-coinrow-coin.css';
import '../../styles/land-coinrow.css';
import '../../styles/land-coinrow-ui.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { gameOpt, type CoinRowView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat, ShareBar } from '../turnkit/RailSeat';
import { useLagged } from './coinArt';
import { CoinRail, type CoinPick } from './CoinRail';
import { coinSfx } from './sounds';

export function CoinRowTable(props: TableProps) {
  const cv = props.view.plugged?.kind === 'coinrow' ? props.view.plugged.coinrow : null;
  if (!cv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Laying out the coins…</p>
      </main>
    );
  }
  return <CoinRowInner {...props} cv={cv} />;
}

function CoinRowInner({ view, actions, bubbles, auth, notes = [], cv }: TableProps & { cv: CoinRowView }) {
  const order = useSeatOrder(view, cv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [gain, setGain] = useState<{ key: number; id: string; n: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const max = gameOpt<string>(view.config, 'values') === 'big' ? 20 : 9;
  const myTurn = playing && cv.turnId === view.meId && !!me && !cv.over;
  const live = myTurn && !busy;
  const leftIds = view.leftPlayers.map((p) => p.id);
  const people = [...view.players, ...view.leftPlayers];
  const seq = cv.last?.seq ?? 0;
  // totals bump when the flying coins land
  const shown = useLagged(cv.totals, seq, 800);
  const onRail = cv.row.reduce((a, b) => a + b, 0);
  const grand = onRail + Object.values(cv.totals).reduce((a, b) => a + b, 0);

  // each take: the coins clink into the taker's tray, a "+n" on their card
  const seen = useRef(seq);
  useEffect(() => {
    const last = cv.last;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    const n = last.values.reduce((a, b) => a + b, 0);
    coinSfx.take(last.values.length);
    tm.later(() => setGain({ key: last.seq, id: last.playerId, n }), 750);
    tm.later(() => setGain((g) => (g?.key === last.seq ? null : g)), 2400);
    if (last.auto && last.playerId === view.meId) actions.toast("⏰ Time's up: coins were taken for you");
  }, [seq]);

  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    show({ text: 'Your turn', sub: cv.takeMax === 2 ? 'Take 1 or 2 coins from either end' : 'Take a coin from either end', tone: 'good' }, 900, 1200);
  }, [myTurn]);

  // the end: the top total gets the light; confetti on my win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const won = order.filter((id) => cv.places[id] === 1);
    if (!won.length) return;
    const iWon = won.includes(view.meId);
    tm.later(() => coinSfx.win(), 900);
    if (iWon) tm.later(() => confettiAt(document.querySelector(`[data-rc-seat="${view.meId}"]`) ?? stageRef.current, { count: 70, spread: 1.1 }), 1000);
    const total = cv.totals[won[0]] ?? 0;
    const text = iWon ? (won.length > 1 ? `You share the win on ${total} 🤝` : `You win with ${total} coins! 💰`) : won.length > 1 ? `Tie on ${total} coins 🤝` : `${name(won[0])} wins with ${total} coins`;
    show({ text, tone: iWon ? 'gold' : 'info' }, 1000, 1800);
  }, [view.phase]);

  const take = async (p: CoinPick) => {
    if (!live) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'coinrow', move: { type: 'take', end: p.end, count: p.count } });
    setBusy(false);
  };
  const nope = () => {
    coinSfx.nope();
    actions.toast(cv.takeMax === 2 ? 'Take from the ends: the first or last 2 coins' : 'Take a coin from either end');
  };

  let status = '';
  if (playing && cv.turnId && !cv.over) status = myTurn ? (cv.takeMax === 2 ? 'Your turn: take 1 or 2 end coins' : 'Your turn: take an end coin') : `${name(cv.turnId)} is choosing`;
  const lastLine = cv.last && (
    <span className="cnr-lastline" style={{ '--tc': colorOf(cv.last.playerId) } as CSSProperties}>
      <i data-no-translate>{name(cv.last.playerId)}</i>
      {` · +${cv.last.values.reduce((a, b) => a + b, 0)}`}
    </span>
  );
  const plaque = (
    <div className="cnr-plaque">
      <b>{onRail}</b>
      <small>{`${cv.row.length} ${cv.row.length === 1 ? 'coin' : 'coins'} left on the rail`}</small>
      {lastLine}
    </div>
  );
  const infoMine = me && (
    <div className="cnr-info">
      <p className="tinfo-counts">
        <span>{`🪙 ${cv.row.length} coins left, worth ${onRail}`}</span>
        <span>{`💰 Your total: ${cv.totals[view.meId] ?? 0}`}</span>
        <span>{cv.takeMax === 2 ? '↔️ Take 1 or 2 coins a turn' : '↔️ Take 1 coin a turn'}</span>
      </p>
    </div>
  );
  const tips = ['Look at what each take leaves for the next player', 'A small coin now can open a big one for you later', 'With 2 players, add up the odd and even places', 'The biggest total wins, not the most coins'];
  const placeOf = (id: string) => cv.places[id] ?? order.length;
  const overLine = (id: string) => (leftIds.includes(id) ? 'Left the game' : `${cv.totals[id] ?? 0} coins`);
  const lead = Math.max(0, ...order.map((id) => cv.totals[id] ?? 0));

  return (
    <main className={cx('table lu-table pt-table pr-wide cnr-table', myTurn && 'pt-my-turn')} style={{ '--turn-col': cv.turnId ? colorOf(cv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room cnr-room" aria-hidden />
      <div className="lu-stage pt-stage cnr-stage">
        <div ref={stageRef} className="lu-plane pt-plane cnr-plane">
          <CoinRail row={cv.row} max={max} takeMax={cv.takeMax} last={cv.last} live={live} myColor={colorOf(view.meId)} onTake={(p) => void take(p)} onNope={nope} onPick={coinSfx.pick} info={plaque} />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = leftIds.includes(id);
          const total = shown[id] ?? 0;
          const turn = playing && id === cv.turnId && !cv.over;
          const place = cv.over ? cv.places[id] : undefined;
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
                  <ShareBar parts={order.map((id) => ({ id, n: cv.totals[id] ?? 0, color: colorOf(id) }))} total={grand} label="Coins taken by each player" />
                  <p>{`💰 ${grand} coins in the row · ${cv.moves} takes`}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
