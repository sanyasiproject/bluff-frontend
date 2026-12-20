// The Khota Sikka table (Wide): forgers on the left rail, the balance over the coin tray in the middle, buttons and the weighing book on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-khotasikka-parts.css';
import '../../styles/land-khotasikka.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import type { KhotaSikkaMoveInput, KhotaSikkaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useOverReady, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { Balance } from './Balance';
import { DirRow, JugaadButton, LockClock, MainButtons, PanChoice } from './Controls';
import { dirWord, duoOf, pts, seatColor, seatColorName } from './logic';
import { Notebook } from './Notebook';
import { Tray } from './Tray';
import { useKhota } from './useKhota';

const TIPS = ['Weigh coins that split the others’ guesses into even groups', 'Your own dealt coins are genuine: use them as known good coins', 'Claim only when one coin is clearly the fake: a wrong claim costs 1', 'A fake never caught pays its forger 4 at the end'];

export function KhotaSikkaTable(props: TableProps) {
  const kv = props.view.plugged?.kind === 'khotasikka' ? props.view.plugged.khotasikka : null;
  if (!kv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Polishing the balance…</p>
      </main>
    );
  }
  return <KhotaInner {...props} kv={kv} />;
}

function KhotaInner({ view, actions, bubbles, auth, notes = [], kv }: TableProps & { kv: KhotaSikkaView }) {
  const order = useSeatOrder(view, kv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  // 2v2: everything in a seat colour takes its team's colour
  const duo = duoOf(kv, view.meId);
  const colorOf = (id: string | null | undefined) => duo.paint(id, seatColor(order.indexOf(id ?? '')));
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view, 2600);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const plainName = (id: string) => people.find((p) => p.id === id)?.name ?? '?';
  const seated = !!me && kv.seats.includes(meId);
  const isOut = (id: string) => kv.out.includes(id);

  const send = async (move: KhotaSikkaMoveInput) => {
    unlockSpeech();
    return actions.gameMove({ kind: 'khotasikka', move });
  };
  const s = useKhota({ kv, meId, seated, playing, name, colorOf, send, onNews: (n) => show({ text: n.text, tone: n.tone === 'bad' ? 'red' : n.tone }, 400, 2000) });

  // my turn to weigh, a new reading, the claim window
  const myTurn = s.loading;
  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    show({ text: 'Your weighing', sub: 'Load the pans, then weigh', tone: 'good' }, 500, 1300);
  }, [myTurn]);
  const seen = useRef(kv.history.length);
  useEffect(() => {
    if (kv.history.length === seen.current) return;
    seen.current = kv.history.length;
    sfx.play(1);
  }, [kv.history.length]);

  const mySeat = kv.seats.indexOf(meId);
  const lockStep = kv.phase === 'forge' || kv.phase === 'claim';
  const infoMine = (
    <div className="ks-info">
      <p className="tinfo-counts">
        <span>{`🪙 ${kv.coins} coins, ${kv.seats.length} fakes`}</span>
        <span>{`⚖️ ${kv.history.length} weighings so far`}</span>
        {seated && <span>{`⚖️ Your weighings left: ${s.counts.weighs}`}</span>}
      </p>
    </div>
  );
  const placeOf = (id: string) => kv.places[id] ?? 1 + order.filter((x) => (kv.scores[x] ?? 0) > (kv.scores[id] ?? 0)).length;
  const fakeLine = (id: string) => {
    const f = kv.forgeries?.[id];
    if (!f) return '';
    return `coin ${f.coin} ${dirWord(f.dir)}${kv.caught.some((c) => c.owner === id) ? ' · caught' : ' · never caught'}`;
  };
  // 2v2: each player's own points (the team's are in the end line)
  const ownPts = (id: string) => (duo.on ? `${duo.mark(id)} own ${pts(duo.own(id) ?? 0)}` : pts(kv.scores[id] ?? 0));
  const overLine = (id: string) => (isOut(id) ? `👋 Left the game · ${ownPts(id)}` : `${ownPts(id)} · ${fakeLine(id)}`);
  const turnCol = kv.phase === 'weigh' && kv.turnId ? colorOf(kv.turnId) : mySeat >= 0 ? colorOf(meId) : '#f6c453';
  const cols = kv.coins === 12 ? 4 : 5;

  return (
    <main className={cx('table lu-table pt-table pr-wide ks-table', (myTurn || s.claiming || s.forging) && 'pt-my-turn')} style={{ '--turn-col': turnCol } as CSSProperties}>
      <div className="lu-room ks-room" aria-hidden />
      <div className="pr-rail pr-left ks-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const lockedNow = kv.lock.locked.includes(id);
          const score = kv.scores[id] ?? 0;
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && kv.phase === 'weigh' && kv.turnId === id}
                mine={id === meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : duo.on ? 'team' : score === 1 || score === -1 ? 'point' : 'points'}
                turnText="Weighing"
                myTurnText="Weigh!"
                skin="ks-seat"
                chip
                chipName={duo.chip(id) ?? seatColorName(kv.seats.indexOf(id))}
              >
                {duo.on && <span className="ks-row team">{`${duo.mark(id)} own ${duo.own(id) ?? 0}`}</span>}
                {out ? (
                  <span className="ks-row out">👋 Left the game</span>
                ) : lockStep && playing && !kv.over ? (
                  // 2v2: the own row shares the line, so just the mark
                  <span className={cx('ks-row', lockedNow ? 'locked' : 'wait')} aria-label={duo.on ? (lockedNow ? 'Locked' : 'Choosing') : undefined}>
                    {duo.on ? (lockedNow ? '✓' : '…') : lockedNow ? '✓ Locked' : 'Choosing…'}
                  </span>
                ) : (
                  <span className="ks-row plain">{`⚖️ ${kv.weighsLeft[id] ?? 0} left`}</span>
                )}
                {kv.caught.some((c) => c.owner === id) && <span className="ks-row caught">🚨 Fake caught</span>}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="ks-stage">
        <Balance {...s.balance} mine={kv.myForgery?.coin ?? null} mate={s.mateCoin} />
        <Tray looks={s.looks} cols={cols} onTap={s.tap} label={s.noting ? 'Coins: tap to mark your notes' : 'Coins'} />
        <DirRow s={s} mine={s.mineLine} />
      </div>
      <div className="pr-rail pr-right ks-side">
        <div className="ks-side-top">
          {duo.banner && <span className="ks-teams">{duo.banner}</span>}
          <LockClock s={s} kv={kv} />
          <JugaadButton s={s} kv={kv} />
        </div>
        <PanChoice s={s} />
        <MainButtons s={s} />
        <Notebook history={kv.history} lastClaims={kv.lastClaims} nameOf={(id) => (id === meId ? 'You' : plainName(id))} colorOf={colorOf} max={8} />
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={s.status}
        mine={myTurn || s.claiming || s.forging}
        infoMine={infoMine}
        tips={TIPS}
        leaveWhat="Your fake stays in the coins but you score no more"
        kickWhat="Their fake stays in the coins but they score no more"
        watchNote="👀 Watching · fakes stay secret till the end"
        youAre={mySeat >= 0 ? { color: colorOf(meId), name: duo.chip(meId) ?? seatColorName(mySeat) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && (
                <div>
                  {duo.endLine && <p className="ks-over-line">{`${duo.endLine} · ${duo.banner}`}</p>}
                  <p className="ks-over-line">{`⚖️ ${kv.history.length} weighings · 🚨 ${kv.caught.length} of ${kv.seats.length} fakes caught`}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
