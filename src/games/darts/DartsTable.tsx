// The Darts table: a big dartboard in a lit cabinet, two-tap sweep aim (up-down line, then left-right line), darts that arc in and thud, chalk slates of points left;
// 1–3 darts a turn (host), whole rounds so everyone gets the same turns, and a bull-off when players hit zero in the same round
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-darts.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { gameLookOf } from '../../lib/gameLooks';
import { confetti, confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { ExtraOffer } from '../../fun/ExtraOffer';
import { DARTS_PER_TURN, EXTRA_NOTES, type DartsView } from '../../types';
import { BullOffMarks, BullOffPanel, closestOf, distText, useBullOff } from './BullOff';
import type { TableProps } from '../registry';
import { useOverReady, useSeatOrder, usePartyBase } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { AimBoard, type AimPhase } from './Aim';
import { bigCall, checkoutHint } from './calls';
import { StuckDart, toPct } from './Dart';
import { DartBoard } from './DartBoard';
import { dartsSfx } from './sounds';

const FLIGHT_MS = 280;
const PLACES = ['1st', '2nd', '3rd', '4th'];
/** "1st" … "8th" */
const placeWord = (n: number) => PLACES[n - 1] ?? `${n}th`;

export function DartsTable(props: TableProps) {
  const dv = props.view.plugged?.kind === 'darts' ? props.view.plugged.darts : null;
  if (!dv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Hanging the board…</p>
      </main>
    );
  }
  return <DartsTableInner {...props} dv={dv} />;
}

interface Pop {
  key: number;
  text: string;
  x: number;
  y: number;
  tone: string;
}

function DartsTableInner({ view, actions, bubbles, auth, notes = [], dv }: TableProps & { dv: DartsView }) {
  const order = useSeatOrder(view, Object.keys(dv.left));
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<Pop | null>(null);
  const [shake, setShake] = useState(0);
  const [thud, setThud] = useState<{ key: number; x: number; y: number } | null>(null);
  const [stamp, setStamp] = useState(0);
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [aim, setAim] = useState<AimPhase>('off');
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const people = [...view.players, ...view.leftPlayers];
  const last = dv.last;
  // older views (an offline engine not yet updated) have none of these: three darts a turn, no rounds, no bull-off
  const perTurn = dv.perTurn ?? DARTS_PER_TURN;
  const round = dv.round ?? 0;
  const waiting = dv.waiting ?? [];
  // the bull-off on show (one that just ended stays a moment, so everyone sees who was closest)
  const { bo, holding } = useBullOff(dv);
  // the turn is done but the darts stay up a moment before the next player (in a bull-off: the thrower's one dart)
  const turnOver = !!dv.turnId && (bo ? holding || bo.thrown.some((d) => d.playerId === dv.turnId) : dv.thrown.length > 0 && (dv.thrown.length >= perTurn || !!last?.bust || dv.left[dv.turnId] === 0));
  const myTurn = playing && dv.turnId === view.meId && !!me;
  const canThrow = myTurn && !turnOver && !busy;

  // each dart: whoosh, thud, the caller's shout; then bust / 180 / checkout moments
  const lastSeq = useRef(last?.seq ?? null);
  useEffect(() => {
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    dartsSfx.whoosh();
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    // a bull-off dart: its distance from the centre, nothing else changes
    if (last.dist !== undefined) {
      later(FLIGHT_MS, () => {
        dartsSfx.thud();
        setThud({ key: last.seq, x: last.x, y: last.y });
        // its distance tag says the rest; only a bull gets a shout
        if (last.ring === 'bull') {
          dartsSfx.good();
          setPop({ key: last.seq, text: 'BULL!', x: last.x, y: last.y, tone: 'bull' });
        }
      });
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
    later(FLIGHT_MS, () => {
      if (last.ring === 'miss') dartsSfx.miss();
      else dartsSfx.thud();
      if (last.ring === 'treble' || last.ring === 'bull') dartsSfx.good();
      const call = bigCall(last);
      setPop({ key: last.seq, text: call.text, x: last.x, y: last.y, tone: last.ring === 'bull' ? 'bull' : call.tone });
      if (last.ring !== 'miss') setThud({ key: last.seq, x: last.x, y: last.y });
      if (last.ring === 'bull') {
        setShake(last.seq);
        navigator.vibrate?.(40);
      }
    });
    const who = name(last.playerId);
    const turnSum = dv.thrown.reduce((a, d) => a + d.score, 0);
    if (last.bust) {
      later(FLIGHT_MS + 350, () => {
        dartsSfx.bust();
        setShake(last.seq);
        setStamp(last.seq);
        navigator.vibrate?.([60, 40, 60]);
        show({ text: 'Bust!', sub: `${who === 'You' ? 'You go' : `${who} goes`} back to ${dv.turnStart}`, tone: 'red' }, 0, 1500);
      });
    } else if (dv.left[last.playerId] === 0) {
      later(FLIGHT_MS + 300, () => {
        dartsSfx.checkout();
        navigator.vibrate?.([30, 30, 90]);
        const place = dv.places[last.playerId];
        // placed at once, or waiting while the others finish the round (a bull-off if someone else hits zero too)
        const sub = place
          ? `${who} ${who === 'You' ? 'finish' : 'finishes'} ${placeWord(place)}`
          : dv.bullOff?.ids.includes(last.playerId)
            ? `${who} hit zero · bull-off next`
            : `${who} hit zero · the others finish the round`;
        show({ text: 'Checkout! 🏁', sub, tone: 'gold' }, 0, 2000);
        const el = boardRef.current;
        [0, 250, 550].forEach((ms) => later(ms, () => confettiAt(el, { count: 40, spread: 1.2 })));
      });
    } else if (perTurn === 3 && last.dart === 3 && dv.thrown.length === 3 && turnSum === 180) {
      later(FLIGHT_MS + 300, () => {
        dartsSfx.oneEighty();
        navigator.vibrate?.([40, 30, 40, 30, 120]);
        show({ text: 'ONE HUNDRED AND EIGHTY!', sub: `${who} · 3 × treble 20`, tone: 'gold' }, 0, 2400);
        [0, 300, 700, 1100].forEach((ms, i) => later(ms, () => confetti(window.innerWidth * (0.2 + i * 0.2), window.innerHeight * 0.3, { count: 50, spread: 1.4 })));
      });
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [last?.seq]);

  // a paid dart again: the same turn has one dart less (and no last one); its shout goes and a banner says who throws again
  const was = useRef(dv);
  useEffect(() => {
    const v = was.current;
    was.current = dv;
    if (!dv.turnId || dv.last || dv.turnId !== v.turnId || dv.round !== v.round || dv.turnStart !== v.turnStart || dv.thrown.length !== v.thrown.length - 1) return;
    setPop(null);
    setThud(null);
    show({ text: 'Throw again!', sub: EXTRA_NOTES.rethrow(people.find((q) => q.id === dv.turnId)?.name ?? 'Someone'), tone: 'info' }, 0, 1700);
  }, [dv]);

  // my turn starts: a chime
  useEffect(() => {
    if (myTurn && !turnOver) sfx.turn();
  }, [myTurn && !turnOver]);

  // a bull-off starts (or an exact tie throws again): a banner with the tied players, after the checkout's
  const boKey = dv.bullOff ? `${dv.bullOff.place}:${dv.bullOff.round}` : '';
  useEffect(() => {
    const b = dv.bullOff;
    if (!b) return;
    const names = b.ids.map((id) => name(id)).join(' · ');
    show(b.round > 1 ? { text: 'Throw again!', sub: `Exact tie · ${names}`, tone: 'gold' } : { text: '🎯 Bull-off!', sub: `Closest to the centre wins · ${names}`, tone: 'gold' }, 2400, 2600);
  }, [boKey]);
  // everyone has thrown: a cheer for the closest
  const best = bo ? closestOf(bo) : [];
  const doneKey = bo && best.length ? `${bo.place}:${bo.round}` : '';
  useEffect(() => {
    if (doneKey && best.length === 1) dartsSfx.checkout();
  }, [doneKey]);

  const toss = async (x: number, y: number) => {
    if (!canThrow) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'darts', move: { type: 'throw', x, y } });
    setBusy(false);
  };

  let status = '';
  if (playing && dv.turnId) {
    if (bo) status = turnOver ? '🎯 Bull-off' : myTurn ? '🎯 Bull-off: aim for the centre' : `🎯 Bull-off: ${name(dv.turnId)} is throwing`;
    else if (turnOver) status = last?.bust ? 'Bust!' : `${name(dv.turnId)}: ${dv.thrown.reduce((a, d) => a + d.score, 0)} this turn`;
    else if (myTurn) status = perTurn === 1 ? 'Tap to stop each line · one dart' : `Tap to stop each line · dart ${dv.thrown.length + 1} of ${perTurn}`;
    else status = `${name(dv.turnId)} is throwing`;
  }
  const mine = dv.left[view.meId];
  const infoMine = me && (
    <p className="tinfo-counts">
      <span>{`🎯 You have ${mine ?? '?'} left`}</span>
      <span>{`🏁 Start ${dv.start}, finish on exactly 0`}</span>
      <span>{perTurn === 1 ? '🎯 One dart a turn' : `🎯 ${perTurn} darts a turn`}</span>
    </p>
  );
  const tips = [
    'Tap once to stop the up-down line, then again to stop the left-right line',
    'Inner ring treble, outer ring double, bull 50',
    "Below 0 is a bust: the turn's darts don't count",
    'Every round is played to the end, so everyone gets the same number of turns',
    'Hit zero in the same round as someone else? A bull-off: closest to the centre wins',
  ];
  const placeOf = (id: string) => dv.places[id] ?? Object.keys(dv.places).length + 1 + order.filter((o) => !dv.places[o] && (dv.left[o] ?? 0) < (dv.left[id] ?? 0)).length;
  const bust = !!last?.bust && dv.thrown.some((d) => d.bust);

  const turnSum = dv.thrown.reduce((a, d) => a + d.score, 0);
  // the slate under the thrower: this turn's darts, then a checkout hint for the darts still in hand; under a waiting player, why
  const slate = (id: string) => {
    if (waiting.includes(id) && !dv.places[id]) return <span className="da-wait">🎯 Hit zero, waiting for the round</span>;
    const bd = bo?.ids.includes(id) ? bo.thrown.find((d) => d.playerId === id) : undefined;
    if (bo?.ids.includes(id)) return <span className={cx('da-wait', best.includes(id) && 'best')}>{bd ? `🎯 Bull-off · ${distText(bd.dist ?? 0)}` : '🎯 Bull-off'}</span>;
    if (!playing || id !== dv.turnId || dv.places[id] || bo) return null;
    const hint = !bust && !turnOver ? checkoutHint(dv.left[id] ?? 0, perTurn - dv.thrown.length) : null;
    return (
      <>
        <span className="da-slate-darts">
          {Array.from({ length: perTurn }, (_, i) => {
            const d = dv.thrown[i];
            return (
              <i key={i} className={cx(d && 'hit', bust && 'bust', d && d.ring !== 'single' && `r-${d.ring}`)}>
                {d ? d.score : '·'}
              </i>
            );
          })}
          <em className={cx(bust && 'bust')}>{bust ? 'BUST' : `= ${turnSum}`}</em>
        </span>
        {hint && <span className="da-hint-line">🎯 {hint}</span>}
      </>
    );
  };

  return (
    <main className={cx('table lu-table pt-table pr-wide da-table', canThrow && 'pt-my-turn')} style={{ ['--turn-col' as string]: dv.turnId ? colorOf(dv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room da-room" aria-hidden />
      <div ref={stageRef} className="lu-stage pt-stage da-stage">
        <div className="da-cabinet" aria-hidden />
        {playing && round > 0 && (
          <span key={round} className="da-round">
            {`Round ${round}`}
          </span>
        )}
        <div ref={boardRef} key={`s${shake}`} className={cx('da-mount', shake > 0 && 'shake', stamp === shake && stamp > 0 && 'hard')}>
          <AimBoard live={canThrow} zone={stageRef} onPhase={setAim} onThrow={(x, y) => void toss(x, y)}>
            <DartBoard />
            {thud && <span key={`t${thud.key}`} className="da-impact" style={{ left: toPct(thud.x), top: toPct(-thud.y) }} aria-hidden />}
            {bo ? (
              <BullOffMarks bo={bo} colorOf={colorOf} lookOf={(id) => gameLookOf(view.players, 'darts', id).flights} lastSeq={last?.seq ?? null} />
            ) : (
              dv.thrown
                .filter((d) => d.dist === undefined)
                .map((d, i) => (
                  <StuckDart key={d.seq} x={d.x} y={d.y} color={colorOf(d.playerId)} look={gameLookOf(view.players, 'darts', d.playerId).flights} fresh={d.seq === last?.seq} dead={bust} tilt={(i - 1) * 9} />
                ))
            )}
            {pop && pop.tone === 'bull' && <span key={`b${pop.key}`} className="da-burst" style={{ left: toPct(pop.x), top: toPct(-pop.y) }} aria-hidden />}
            {pop && (
              <span key={`p${pop.key}`} className={cx('da-pop', `tone-${pop.tone}`)} style={{ left: toPct(Math.max(-0.75, Math.min(0.75, pop.x))), top: toPct(-Math.max(-0.7, Math.min(0.85, pop.y))) }}>
                {pop.text}
              </span>
            )}
          </AimBoard>
          {bo && playing && <BullOffPanel bo={bo} turnId={dv.turnId} name={name} colorOf={colorOf} />}
          {bust && stamp > 0 && stamp === last?.seq && (
            <span key={`st${stamp}`} className="da-stamp" aria-hidden>
              BUST
            </span>
          )}
          {canThrow && (aim === 'y' || aim === 'x') && (
            <span key={aim} className="da-step" aria-live="polite">
              <i>{aim === 'y' ? 1 : 2}</i>
              {aim === 'y' ? '👆 Tap to stop: up-down' : '👆 Tap to stop: left-right'}
            </span>
          )}
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const p = view.players.find((x) => x.id === id);
          // only a player on 0 checked out; the last one standing keeps points left; on 0 without a place: waiting for the round or in the bull-off
          const place = dv.left[id] === 0 ? dv.places[id] : undefined;
          const atZero = !place && dv.left[id] === 0 && (waiting.includes(id) || !!bo?.ids.includes(id));
          return {
            id,
            corner: cornerOf(id),
            node: (
              <>
                <RailSeat
                  player={p}
                  goneName={people.find((x) => x.id === id)?.name}
                  color={colorOf(id)}
                  turn={playing && id === dv.turnId}
                  mine={id === view.meId}
                  bubble={bubbleOf(id)}
                  turnEndsAt={turnEndsAt}
                  turnSec={view.config.turnSec}
                  onTap={p && p.id !== view.meId ? () => base.setTarget(p.id) : undefined}
                  skin="da-slate"
                  big={place ? `🏁 ${placeWord(place)}` : dv.left[id]}
                  bigKey={place ? `p${place}` : dv.left[id]}
                  label={place ? 'checked out' : atZero ? 'hit zero' : 'left'}
                  turnText={bo ? 'Bull-off' : 'Throwing'}
                  chip
                >
                  {slate(id)}
                </RailSeat>
                {/* my last dart once more, under my darts */}
                {id === view.meId && <ExtraOffer className="da-offer" />}
              </>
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
        mine={canThrow}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your darts come off the board"
        kickWhat="Their darts come off the board"
        watchNote="👀 Watching · you'll play next game"
        over={overReady && <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={(id) => (dv.left[id] === 0 ? '🏁 checked out' : `🎯 ${dv.left[id]} left`)} onNext={() => base.setOverSeen(true)} />}
      />
    </main>
  );
}
