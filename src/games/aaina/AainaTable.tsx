// The Aaina Mahal table: the mirror palace floor in the middle, player cards on the left rail, the spare tray on the right; pick an arrow, see the push worked out, push
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-aaina.css';
import '../../styles/land-aaina-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { sameAainaSlot, type AainaMoveInput, type AainaSlot, type AainaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { AainaBoard, type AainaLamp, type AainaPop, type AainaRayDraw } from './AainaBoard';
import { AainaRecap, LampChip, SpareTray, type GainLine } from './AainaParts';
import { useTileFly } from './fly';
import { arriveMs, flipTile, lineName, planPush } from './geom';
import { aainaSfx } from './sounds';

export function AainaTable(props: TableProps) {
  const av = props.view.plugged?.kind === 'aaina' ? props.view.plugged.aaina : null;
  if (!av) {
    return (
      <main className="screen center-screen">
        <p className="muted">Lighting the lamps…</p>
      </main>
    );
  }
  return <AainaInner {...props} av={av} />;
}

const pts = (n: number) => (n === 1 ? '1 point' : `${n} points`);

function AainaInner({ view, actions, bubbles, auth, notes = [], av }: TableProps & { av: AainaView }) {
  const order = useSeatOrder(view, av.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<AainaSlot | null>(null);
  const [flip, setFlip] = useState(false);
  const [slide, setSlide] = useState<{ seq: number; at: AainaSlot } | null>(null);
  const [pops, setPops] = useState<AainaPop[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const fly = useTileFly(boardRef, trayRef);
  const turnEndsAt = useTurnEndsAt(view);
  // the podium waits for the last push's light to land
  const overReady = useOverHold(view, !!slide);
  const myTurn = playing && av.turnId === view.meId && !!me && !av.out.includes(view.meId);
  const live = myTurn && !busy;
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const isOut = (id: string) => av.out.includes(id);
  const scoring = order.filter((id) => !isOut(id));
  const tileIn = flip ? flipTile(av.spare) : av.spare;
  const plan = useMemo(
    () => (myTurn && pick ? planPush(av.tiles, av.lanterns, av.murals, pick, tileIn, scoring) : null),
    [myTurn, pick, av.tiles, av.lanterns, av.murals, tileIn, scoring.join()],
  );

  // a new turn: nothing picked, the spare as it came
  useEffect(() => {
    setPick(null);
    setFlip(false);
  }, [av.turnId, av.moves]);

  // each push: the line slides, the dropped tile flies to the tray, the light sweeps back and lit murals chime
  const seen = useRef(av.last?.seq ?? 0);
  // when the last push's light has landed (banners wait for it)
  const settleAt = useRef(0);
  const settle = (min: number) => Math.max(min, settleAt.current - Date.now());
  useEffect(() => {
    const last = av.last;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    const still = reducedMotion();
    const gains = Object.entries(last.gained).filter(([, n]) => n > 0);
    const land = (id: string) => (still ? 200 : arriveMs(av.beams[id]?.points ?? []));
    const end = Math.max(900, ...gains.map(([id]) => land(id)));
    const mine = last.gained[view.meId] ?? 0;
    // a gold "+N for you" holds the strip a moment before the next banner
    settleAt.current = Date.now() + end + (mine > 0 ? 1500 : 300);
    aainaSfx.slide();
    if (!still) {
      setSlide({ seq: last.seq, at: last.at });
      fly.launch(last.seq, last.at, av.spare, 60);
      tm.later(() => setSlide((s) => (s?.seq === last.seq ? null : s)), end + 1500);
    }
    setPops(gains.map(([id, n]) => ({ key: `${last.seq}.${id}`, slot: av.beams[id].exit, text: `+${n}`, color: colorOf(id) })));
    tm.later(() => setPops((p) => p.filter((x) => !x.key.startsWith(`${last.seq}.`))), end + 1600);
    gains.forEach(([id, n]) => tm.later(() => aainaSfx.chime(n), land(id)));
    if (!gains.length) tm.later(() => aainaSfx.sweep(), 420);
    if (mine > 0) show({ text: `✨ +${mine} for you`, sub: last.playerId === view.meId ? 'Your light found a mural' : `${name(last.playerId)}'s push lit your mural`, tone: 'gold' }, end, 1500);
    if (last.auto && last.playerId === view.meId) actions.toast("⏰ Time's up: a push was made for you");
    if (last.playerId !== view.meId) navigator.vibrate?.(15);
  }, [av.last?.seq]);

  // my turn: a short banner once the last push has settled
  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    const lastRound = av.round === av.rounds;
    show({ text: 'Your turn', sub: lastRound ? 'Last round: make it count' : 'Flip the spare if you like, then pick an arrow', tone: 'good' }, settle(150), 1500);
  }, [myTurn, av.moves]);

  // the last round starts
  const roundSeen = useRef(av.round);
  useEffect(() => {
    const was = roundSeen.current;
    roundSeen.current = av.round;
    if (av.round === was || av.round !== av.rounds || !playing || myTurn) return;
    show({ text: 'Last round!', sub: 'One more push each', tone: 'info' }, settle(200), 1500);
  }, [av.round]);

  // someone left: their lamp stays lit but scores no more
  const outSeen = useRef(av.out.length);
  useEffect(() => {
    const fresh = av.out.slice(outSeen.current);
    outSeen.current = av.out.length;
    if (!fresh.length || view.phase === 'over') return;
    show({ text: `${name(fresh[fresh.length - 1])} left the palace`, sub: 'Their lamp still shines but scores no more', tone: 'info' }, 300, 1900);
  }, [av.out.length]);

  // the end: a fanfare, and confetti over the palace when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const top = view.winnerIds;
    const iWon = top.includes(view.meId);
    const wait = settle(500);
    tm.later(() => aainaSfx.win(), wait);
    if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), wait + 100);
    const w = top[0];
    if (w) show({ text: iWon ? (top.length > 1 ? 'You share the win! 🪞' : 'The palace is yours! 🪞') : `${name(w)} wins`, sub: pts(av.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, wait, 1900);
  }, [view.phase]);

  const send = async (move: AainaMoveInput) => {
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'aaina', move });
    setBusy(false);
    if (!ok) aainaSfx.nope();
  };
  const onPick = (s: AainaSlot) => {
    if (!live) return;
    unlockSpeech();
    if (sameAainaSlot(s, av.blocked)) {
      aainaSfx.nope();
      return actions.toast("You can't push back the line just pushed");
    }
    aainaSfx.pick();
    setPick((p) => (sameAainaSlot(p, s) ? null : s));
  };
  const onFlip = () => {
    if (!live || av.spare === 0) return;
    aainaSfx.flip();
    setFlip((f) => !f);
  };
  const onPush = () => {
    if (!live || !pick) return;
    void send({ type: 'push', side: pick.side, index: pick.index, tile: tileIn });
  };

  const lamps: AainaLamp[] = order.flatMap((id) => (av.lanterns[id] ? [{ id, slot: av.lanterns[id], color: colorOf(id), dim: isOut(id) }] : []));
  const beams = plan ? plan.beams : av.beams;
  const rays: AainaRayDraw[] = order.flatMap((id) => (beams[id] ? [{ id, beam: beams[id], color: colorOf(id), dim: isOut(id) }] : []));
  const finalRays: AainaRayDraw[] = order.flatMap((id) => (av.beams[id] ? [{ id, beam: av.beams[id], color: colorOf(id), dim: isOut(id) }] : []));
  const forWho = (id: string) => (id === view.meId ? 'for you' : `for ${name(id)}`);
  const gains: GainLine[] = [];
  if (plan) {
    const mine = plan.gained[view.meId] ?? 0;
    gains.push({ key: 'me', text: mine ? `+${mine} for you` : 'Nothing for you', color: colorOf(view.meId), none: !mine });
    for (const id of order) if (id !== view.meId && (plan.gained[id] ?? 0) > 0) gains.push({ key: id, text: `+${plan.gained[id]} ${forWho(id)}`, color: colorOf(id) });
  }
  const last = av.last;
  const lastGains = last ? order.filter((id) => (last.gained[id] ?? 0) > 0).map((id) => `+${last.gained[id]} ${forWho(id)}`) : [];
  const lastLine = last ? `${name(last.playerId)} pushed ${lineName(last.at)}${lastGains.length ? ` · ${lastGains.join(' · ')}` : ''}` : '';

  let status = '';
  if (playing && av.turnId) {
    if (myTurn) status = busy ? 'Pushing…' : pick ? 'See where the light goes, then Push' : 'Your turn: pick an arrow to push the spare in';
    else status = `${name(av.turnId)} is choosing a push`;
  }
  const myScore = av.scores[view.meId] ?? 0;
  const infoMine = me && (
    <div className="aa-info">
      <p className="tinfo-counts">
        <span>{`🪞 Round ${av.round} of ${av.rounds}`}</span>
        <span>{`✨ You have ${pts(myScore)}`}</span>
        <span>{`🔁 ${av.moves} pushes played`}</span>
      </p>
    </div>
  );
  const tips = ['Flip the spare mirror to bend the light the other way', "Every push moves every beam: watch your rivals' light too", 'A beam that ends on a mural scores it after every push', "You can't push straight back the line just pushed"];
  const rankOf = (id: string) => 1 + order.filter((x) => (av.scores[x] ?? 0) > (av.scores[id] ?? 0)).length;
  const placeOf = (id: string) => av.places[id] ?? rankOf(id);
  const overLine = (id: string) => (leftIds.includes(id) || isOut(id) ? `👋 Left · ${pts(av.scores[id] ?? 0)}` : pts(av.scores[id] ?? 0));
  const waiting = playing && av.turnId && !myTurn ? `${name(av.turnId)} is choosing a push` : view.phase === 'over' ? 'Game over' : '';

  return (
    <main className={cx('table lu-table pt-table pr-wide aa-table', myTurn && 'pt-my-turn')} style={{ ['--turn-col' as string]: av.turnId ? colorOf(av.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room aa-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div ref={boardRef} className="lu-plane pt-plane aa-stage">
          <AainaBoard
            tiles={plan ? plan.tiles : av.tiles}
            lamps={lamps}
            murals={av.murals}
            rays={rays}
            arrows={playing ? { blocked: av.blocked, picked: pick, live, onPick } : undefined}
            ghost={plan ? { at: plan.at, out: plan.out } : null}
            slide={plan ? null : slide}
            pops={pops}
            label="Mirror palace floor: push arrows round the edge"
          />
        </div>
      </div>
      <div className="pr-rail pr-left aa-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id) || leftIds.includes(id);
          const score = av.scores[id] ?? 0;
          const got = last?.gained[id] ?? 0;
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === av.turnId}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : score === 1 ? 'point' : 'points'}
                turnText="Choosing"
                myTurnText="Push!"
                skin="aa-seat"
                chip
                icon={<LampChip color={colorOf(id)} dim={out} />}
              >
                {out ? <span className="aa-row out">👋 Left</span> : got > 0 ? <span key={last?.seq} className="aa-row gain">{`✨ +${got} last push`}</span> : null}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="pr-rail pr-right aa-side">
        <SpareTray
          round={av.round}
          rounds={av.rounds}
          tile={myTurn ? tileIn : av.spare}
          mine={myTurn}
          busy={busy}
          waiting={waiting}
          plan={plan}
          gains={gains}
          onFlip={onFlip}
          onPush={onPush}
          tileRef={trayRef}
          landing={fly.landing}
          lastLine={lastLine}
        />
      </div>
      {fly.node}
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
        leaveWhat="Your lamp stays lit but you score no more"
        kickWhat="Their lamp stays lit but they score no more"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<LampChip color={colorOf(view.meId)} />}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && <AainaRecap av={av} lamps={lamps} rays={finalRays} />}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
