// The Imli Daana table (Wide): players on the left rail, the ring on felt in a walnut frame in the middle, the sow panel on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-imli.css';
import '../../styles/land-imli-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { useTimeouts } from '../../lib/useTimeouts';
import type { ImliView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { IMLI_COLOR_NAMES, imliSeatColor, imliTeamLine, imliTrace, pitBadge, planLine, seedsOf, sowLine } from './logic';
import { ImliRing, type ImliPop, type ImliReplay } from './Ring';
import { imliSfx } from './sounds';
import { useImliHints } from './hints';

export function ImliTable(props: TableProps) {
  const iv = props.view.plugged?.kind === 'imli' ? props.view.plugged.imli : null;
  if (!iv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Filling the pits…</p>
      </main>
    );
  }
  return <ImliInner {...props} iv={iv} />;
}

const STEP_MS = 110;

function ImliInner({ view, actions, bubbles, auth, notes = [], iv }: TableProps & { iv: ImliView }) {
  const order = useSeatOrder(view, iv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  // 2v2 (iv.teams set): partners sit opposite and wear their team's colour; banks pool by team
  const teams = !!iv.teams;
  const colorOf = (id: string | null | undefined) => imliSeatColor(iv, iv.seats.indexOf(id ?? ''));
  const teamOf = (id: string | null | undefined) => (teams ? Math.max(0, iv.seats.indexOf(id ?? '')) % 2 : -1);
  const myTeam = teams && iv.seats.includes(view.meId) ? teamOf(view.meId) : -1;
  const partnerOf = (id: string) => (teams ? (iv.teams!.find((tm) => tm.includes(id))?.find((x) => x !== id) ?? null) : null);
  const teamLine = imliTeamLine(iv);
  // 2v2: the winning team, or 2 for a tie
  const winTeam = teams && view.winnerIds.length ? (iv.teams!.every((tm) => tm.some((id) => view.winnerIds.includes(id))) ? 2 : teamOf(view.winnerIds[0])) : -1;
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [again] = useTapAgainToPlace();
  const [hints, setHints] = useImliHints();
  const [replay, setReplay] = useState<ImliReplay | null>(null);
  const [pops, setPops] = useState<ImliPop[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverHold(view, !!replay);
  const two = iv.seats.length === 2;
  const myTurn = playing && iv.turnId === view.meId && !!me && !iv.out.includes(view.meId);
  const live = myTurn && !busy;
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const isOut = (id: string) => iv.out.includes(id) || leftIds.includes(id);
  const rivalOf = (id: string) => iv.seats.find((s) => s !== id) ?? id;
  const plan = useMemo(() => (myTurn && pick !== null && iv.pits[pick] > 0 ? imliTrace(iv.pits, pick, iv.seats.length, iv.kitty) : null), [myTurn, pick, iv.pits, iv.kitty]);
  const onRing = iv.pits.reduce((a, b) => a + b, 0);
  const dealing = playing && !iv.over && iv.turnId === null;

  // a new turn: nothing picked
  useEffect(() => setPick(null), [iv.turnId, iv.moves, iv.game]);

  // each sow: seeds drop one by one along the ring, then the landing pit flashes; a banner when it's about me
  const prevPits = useRef(iv.pits);
  const prevKitty = useRef(iv.kitty);
  const seen = useRef(iv.last?.seq ?? 0);
  const settleAt = useRef(0);
  const settle = (min: number) => Math.max(min, settleAt.current - Date.now());
  useEffect(() => {
    const last = iv.last;
    const before = prevPits.current;
    const kitty = prevKitty.current;
    prevPits.current = iv.pits;
    prevKitty.current = iv.kitty;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    const t = before.length === iv.pits.length && before[last.from] > 0 ? imliTrace(before, last.from, iv.seats.length, kitty) : null;
    const steps = t ? t.steps : [{ pit: last.land, toll: false }];
    const still = reducedMotion();
    const end = still ? 200 : steps.length * STEP_MS + 450;
    settleAt.current = Date.now() + end + 300;
    const who = last.playerId;
    setLog((l) => [sowLine(last, name(who), two, name(rivalOf(who))), ...l].slice(0, 4));
    if (!still) {
      setReplay({ seq: last.seq, from: last.from, steps, color: colorOf(who), capture: last.capture > 0 });
      tm.later(() => setReplay((r) => (r?.seq === last.seq ? null : r)), end + 200);
    }
    imliSfx.sow(steps.length, (still ? 40 : STEP_MS) / 1000);
    steps.forEach((s, i) => s.toll && imliSfx.toll(((still ? 40 : STEP_MS) * i) / 1000));
    const landAt = still ? 100 : steps.length * STEP_MS;
    const won = last.capture + last.kittyWon;
    const popText = last.capture ? `+${won}` : '✗';
    const key = `${last.seq}`;
    tm.later(() => {
      if (last.capture) imliSfx.capture();
      else imliSfx.stray();
      setPops((p) => [...p, { key, pit: last.land, text: popText, color: last.capture ? colorOf(who) : '#bdbdbd' }]);
    }, landAt);
    tm.later(() => setPops((p) => p.filter((x) => x.key !== key)), landAt + 1300);
    const gainMine = who === view.meId ? last.capture + last.kittyWon + last.toll : 0;
    const gainMate = who !== view.meId && who === partnerOf(view.meId) ? last.capture + last.kittyWon + last.toll : 0;
    if (gainMine > 0 && last.capture) show({ text: `🫘 +${gainMine} for you`, sub: last.kittyWon ? `Captured ${last.capture} and the kitty's ${last.kittyWon}` : `Captured ${last.capture}`, tone: 'gold' }, landAt, 1400);
    else if (gainMate > 0 && last.capture) show({ text: `🫘 +${gainMate} for your team`, sub: `Your partner captured ${last.capture}`, tone: 'good' }, landAt, 1300);
    else if (two && last.stray && who !== view.meId) show({ text: '🫘 +1 for you', sub: `${name(who)}'s last seed strayed to you`, tone: 'good' }, landAt, 1300);
    if (last.auto && who === view.meId) actions.toast("⏰ Time's up: a pit was sown for you");
    if (who !== view.meId) navigator.vibrate?.(15);
  }, [iv.last?.seq]);

  // my turn: a short banner once the last sow has settled
  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    show({ text: 'Your turn', sub: 'Tap any pit with seeds', tone: 'good' }, settle(150), 1300);
  }, [myTurn, iv.moves]);

  // a match: the ring empties, then the next game is dealt
  const gameSeen = useRef(iv.game);
  useEffect(() => {
    if (iv.game === gameSeen.current) return;
    gameSeen.current = iv.game;
    show({ text: `Game ${iv.game} of ${iv.games}`, sub: `${name(iv.firstId)} ${iv.firstId === view.meId ? 'sow' : 'sows'} first`, tone: 'info' }, 200, 1700);
  }, [iv.game]);
  useEffect(() => {
    if (dealing) show({ text: `Game ${iv.game} done`, sub: 'The ring is empty. Banks add up', tone: 'info' }, settle(300), 1600);
  }, [dealing]);

  // someone left: their seeds stay banked
  const outSeen = useRef(iv.out.length);
  useEffect(() => {
    const fresh = iv.out.slice(outSeen.current);
    outSeen.current = iv.out.length;
    if (!fresh.length || view.phase === 'over') return;
    show({ text: `${name(fresh[fresh.length - 1])} left`, sub: 'Their seeds stay banked, but they sow no more', tone: 'info' }, 300, 1800);
  }, [iv.out.length]);

  // the end: a fanfare, and confetti over the ring when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const top = view.winnerIds;
    const iWon = top.includes(view.meId);
    const wait = settle(500);
    tm.later(() => imliSfx.win(), wait);
    if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), wait + 100);
    const w = top[0];
    if (w && teams) show({ text: winTeam === 2 ? 'Tie 🤝' : iWon ? 'Your team wins! 🫘' : `${TEAM_NAMES[teamOf(w)]} wins`, sub: seedsOf(iv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, wait, 1900);
    else if (w) show({ text: iWon ? (top.length > 1 ? 'You share the win! 🫘' : 'The most seeds are yours! 🫘') : `${name(w)} wins`, sub: seedsOf(iv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, wait, 1900);
  }, [view.phase]);

  // one sow at a time, even when a tap and a click land together
  const sending = useRef(false);
  const sow = async (pit: number) => {
    if (!live || sending.current || iv.pits[pit] === 0) return;
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'imli', move: { type: 'sow', pit } });
    sending.current = false;
    setBusy(false);
    if (!ok) imliSfx.nope();
  };
  const onPick = (pit: number) => {
    unlockSpeech();
    if (!live) return;
    if (iv.pits[pit] === 0) {
      imliSfx.nope();
      return actions.toast('That pit is empty');
    }
    if (pick === pit) return again ? void sow(pit) : setPick(null);
    imliSfx.pick();
    setPick(pit);
  };

  const badges = myTurn && hints ? iv.pits.map((_, i) => pitBadge(iv, i)) : null;
  const lastWho = iv.last?.playerId ?? null;
  const centerBig = two ? String(onRing) : `🏺 ${iv.kitty}`;
  // 2v2: the team banner in the ring's middle
  const centerSmall = teamLine ?? (two ? 'seeds on the ring' : `kitty · ${onRing} on the ring`);
  let status = '';
  if (playing) {
    if (dealing) status = 'Dealing the next game…';
    else if (myTurn) status = busy ? 'Sowing…' : pick !== null ? 'See where it lands, then Sow' : 'Your turn: tap any pit with seeds';
    else if (iv.turnId) status = `${name(iv.turnId)} is sowing`;
  }
  const hint = plan ? planLine(plan, two) : myTurn ? 'Tap a pit to see where its last seed lands' : iv.over ? 'Seeds left on the ring do not score' : 'Dashed ring: where the last seed landed';
  const infoMine = me && (
    <div className="im-info">
      <p className="tinfo-counts">
        {iv.games > 1 && <span>{`🫘 Game ${iv.game} of ${iv.games}`}</span>}
        <span>{myTeam >= 0 ? `${TEAM_MARKS[myTeam]} Your team has ${seedsOf(iv.scores[view.meId] ?? 0)}` : `🏦 You have ${seedsOf(iv.scores[view.meId] ?? 0)}`}</span>
        {myTeam >= 0 && <span>{`🏦 You banked ${seedsOf(iv.ownScores?.[view.meId] ?? 0)}`}</span>}
        <span>{`⭕ ${seedsOf(onRing)} on the ring`}</span>
      </p>
    </div>
  );
  const tips = teams
    ? ['Your team pools its seeds: a capture by your partner counts for you too', 'Turns go 🔵, 🟠, 🔵, 🟠: a rival sows right after you', 'Leave no pit holding 1 to 4 seeds where a rival can land', 'Your last seed captures a pit holding 1 to 4 seeds']
    : ['Every pit is shared: sow whichever pit helps you most', 'Your last seed captures a pit holding 1 to 4 seeds', 'Full pits (5) pay you a toll as your seeds pass', "Watch what your sow leaves for the next player: they sow the same ring"];
  const placeOf = (id: string) => iv.places[id] ?? 1 + order.filter((x) => (iv.scores[x] ?? 0) > (iv.scores[id] ?? 0)).length;
  const overLine = (id: string) => (isOut(id) ? `👋 Left · ${seedsOf(iv.scores[id] ?? 0)}` : teams ? `🫘 own ${iv.ownScores?.[id] ?? 0}` : seedsOf(iv.scores[id] ?? 0));

  return (
    <main className={cx('table lu-table pt-table pr-wide im-table', myTurn && 'pt-my-turn')} style={{ ['--turn-col' as string]: iv.turnId ? colorOf(iv.turnId) : '#f6c453' } as CSSProperties}>
      <div className="lu-room im-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div ref={boardRef} className="lu-plane pt-plane im-stage">
          <ImliRing
            pits={iv.pits}
            live={live}
            picked={pick}
            path={plan ? plan.steps : null}
            lastFrom={iv.last && !dealing ? iv.last.from : null}
            lastLand={iv.last && !dealing ? iv.last.land : null}
            lastColor={colorOf(lastWho)}
            replay={replay}
            pops={pops}
            badges={badges}
            centerBig={centerBig}
            centerSmall={centerSmall}
            onPick={onPick}
          />
        </div>
      </div>
      <div className="pr-rail pr-left im-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const score = iv.scores[id] ?? 0;
          const bank = iv.banks[id] ?? 0;
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === iv.turnId}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : teams ? `${TEAM_MARKS[teamOf(id)]} own ${iv.ownScores?.[id] ?? 0}` : score === 1 ? 'seed' : 'seeds'}
                turnText="Sowing"
                myTurnText="Sow!"
                skin="im-seat"
              >
                {out ? <span className="im-row out">👋 Left</span> : iv.games > 1 && iv.game > 1 ? <span className="im-row">{`🫘 ${bank} this game`}</span> : null}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="pr-rail pr-right im-side">
        <div className={cx('im-panel', myTurn && 'mine')}>
          <div className="im-panel-top">
            <b>{iv.games > 1 ? `Game ${iv.game} of ${iv.games}` : 'One game'}</b>
            <small>{two ? 'Stray seeds go to your rival' : `Kitty ${iv.kitty}: the next capture takes it`}</small>
          </div>
          <p className={cx('im-hint', plan && 'plan')} aria-live="polite">{hint}</p>
          <button type="button" className={cx('im-hints-toggle', hints && 'on')} aria-pressed={hints} onClick={() => setHints(!hints)}>
            {hints ? '🎯 Landing hints: on' : '🎯 Landing hints: off'}
          </button>
          <ul className="im-log" aria-label="Last sows">
            {log.slice(0, 3).map((l, i) => (
              <li key={`${l}${i}`}>{l}</li>
            ))}
          </ul>
          <button type="button" className="btn primary im-sow" disabled={!live || pick === null} onClick={() => pick !== null && void sow(pick)}>
            {myTurn ? (pick !== null ? `Sow ${seedsOf(iv.pits[pick])}` : 'Pick a pit') : dealing ? 'Dealing…' : 'Waiting…'}
          </button>
        </div>
      </div>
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
        leaveWhat={teams ? 'Your banked seeds stay with your team; your partner sows on alone' : 'Your banked seeds stay, but you sow no more'}
        kickWhat={teams ? 'Their banked seeds stay with their team; their partner sows on alone' : 'Their banked seeds stay, but they sow no more'}
        watchNote="👀 Watching · you'll play next game"
        youAre={{ color: colorOf(view.meId), name: myTeam >= 0 ? TEAM_NAMES[myTeam] : IMLI_COLOR_NAMES[Math.max(0, iv.seats.indexOf(view.meId)) % IMLI_COLOR_NAMES.length] }}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && winTeam >= 0 && teamLine && (
                <div className="im-over-recap">
                  <p className="im-over-team">{winTeam === 2 ? '🤝 Tie' : `🏆 ${TEAM_NAMES[winTeam]} wins`}</p>
                  <p className="im-over-team">{teamLine}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
