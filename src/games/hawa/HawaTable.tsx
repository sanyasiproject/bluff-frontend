// The Hawa Ka Rukh table (Wide): pilots on the left, the whole strip on felt with the timeline and log in the middle, the clock, my balloons, Up / Hold / Down and Lock in on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-hawa-board.css';
import '../../styles/land-hawa.css';
import '../../styles/land-hawa-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { HAWA_LOCK_MS, type HawaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { HawaBoard } from './HawaBoard';
import { TEAM_COLOR_NAMES, TEAM_COLORS, TEAM_MARKS } from '../mindkit/sides';
import { ghostOf, HAWA_COLOR_NAMES, HAWA_CHOICES, hawaSeatColor, hawaTeamOf, hawaTeamResult, initialOf, LAYER_NAME, myBalloons, perSeat, useHawaDraft, useHawaLog, useLockLeft } from './logic';
import { HawaDock, HawaTeamBar, HawaTimeline, LayerPick } from './parts';
import { hawaSfx } from './sounds';

export function HawaTable(props: TableProps) {
  const hv = props.view.plugged?.kind === 'hawa' ? props.view.plugged.hawa : null;
  if (!hv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Filling the balloons…</p>
      </main>
    );
  }
  return <HawaInner {...props} hv={hv} />;
}

function HawaInner({ view, actions, bubbles, auth, notes = [], hv }: TableProps & { hv: HawaView }) {
  const order = useSeatOrder(view, hv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const tm = useTimeouts();
  const overReady = useOverHold(view, false, 3200);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const plain = (id: string) => people.find((p) => p.id === id)?.name ?? '?';
  // 2v2: seats in their team's colour
  const hawaColor = (seat: number) => hawaSeatColor(hv, seat);
  const colorOf = (id: string | null | undefined) => hawaColor(hv.seats.indexOf(id ?? ''));
  const myTeam = hawaTeamOf(hv, hv.seats.indexOf(view.meId));
  const nameOf = (s: number) => name(hv.seats[s]);
  const mySeat = hv.seats.indexOf(meId);
  const seated = !!me && mySeat >= 0;
  const inPlay = seated && !hv.out.includes(meId) && !hv.over;
  const myLocked = hv.myLock !== null || hv.lock.locked.includes(meId);
  const open = playing && !hv.over && hv.lock.endsAt !== null;
  const [busy, setBusy] = useState(false);
  const live = open && inPlay && !myLocked && !busy;
  const per = perSeat(hv);
  const [draft, setDraft] = useHawaDraft(hv, per);
  const mine = myBalloons(hv, mySeat);
  const [sel, setSel] = useState(0);
  const cur = mine.find((b) => b.k === sel) ?? mine[0];
  const [pinLayer, setPinLayer] = useState<number | null>(null);
  const autoLayer = cur ? (cur.out ? 1 : Math.max(0, Math.min(2, cur.layer + (draft[cur.k] ?? 0)))) : 2;
  const layer = pinLayer ?? autoLayer;
  const left = useLockLeft(hv.lock);
  const log = useHawaLog(hv, nameOf);
  const boardRef = useRef<HTMLDivElement>(null);
  const ghosts = useMemo(() => (inPlay ? mine.flatMap((b) => (b.out ? [ghostOf(hv, b, 0)] : HAWA_CHOICES.map((d) => ghostOf(hv, b, d)))) : []), [inPlay, hv.balloons, hv.round, mySeat]);

  // a new round starts on my first balloon still flying
  useEffect(() => {
    const first = mine.find((b) => !b.out) ?? mine[0];
    if (first) setSel(first.k);
  }, [hv.round]);

  // the last three seconds tick while I still have to choose
  useEffect(() => {
    if (live && left !== null && left > 0 && left <= 3) hawaSfx.tick(left === 1);
  }, [left]);

  // a reveal: the gust, then my points, a jam or a lost balloon
  const seen = useRef(hv.last?.round ?? 0);
  useEffect(() => {
    const l = hv.last;
    if (!l || l.round === seen.current) return;
    seen.current = l.round;
    hawaSfx.drift();
    const gain = l.gained[meId] ?? 0;
    const lostMine = l.lost.filter((x) => x.seat === mySeat);
    const jams = hv.holders.filter((h) => h === -2).length;
    tm.later(() => {
      if (lostMine.length) hawaSfx.lost();
      else if (gain > 0) hawaSfx.score();
      else if (jams > 0) hawaSfx.jam();
    }, 750);
    if (lostMine.length) show({ text: `Balloon ${lostMine[0].k + 1} blew off the edge`, sub: 'It relaunches from home next round', tone: 'red' }, 800, 1800);
    else if (seated && gain > 0) show({ text: `+${gain} from the villages`, tone: 'good' }, 800, 1400);
    if (!hv.over && hv.round === hv.shiftRound) {
      tm.later(() => hawaSfx.shift(), 2400);
      show({ text: 'Monsoon shift!', sub: 'The high wind now blows west', tone: 'info' }, 2400, 2200);
    }
  }, [hv.last?.round]);

  // the end: confetti over the strip for the winners
  const wasOver = useRef(hv.over);
  useEffect(() => {
    if (!hv.over || wasOver.current) return;
    wasOver.current = true;
    if (!view.stopped && hv.winnerIds.includes(meId) && !reducedMotion()) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.2 }), 900);
  }, [hv.over]);

  const choose = (d: number) => {
    unlockSpeech();
    if (!live || !cur || cur.out) return hawaSfx.nope();
    setDraft(cur.k, d);
    hawaSfx.set(d);
    void actions.gameMove({ kind: 'hawa', move: { type: 'set', balloon: cur.k, d: d as -1 | 0 | 1 } });
  };
  const pick = (k: number) => {
    unlockSpeech();
    setSel(k);
    setPinLayer(null);
    hawaSfx.pick();
  };
  // one lock at a time, even when a tap and a click land together
  const sending = useRef(false);
  const lock = async () => {
    if (!live || sending.current) return;
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'hawa', move: { type: 'lock', d: draft.slice(0, per).map((x) => x as -1 | 0 | 1) } });
    sending.current = false;
    setBusy(false);
    if (!ok) return;
    hawaSfx.lock();
    navigator.vibrate?.(20);
  };

  const waiting = hv.seats.filter((id) => !hv.out.includes(id) && !hv.lock.locked.includes(id)).length;
  const scoreOf = (id: string) => hv.scores[id] ?? 0;
  const shiftNow = hv.round >= hv.shiftRound;
  let status = '';
  if (open) {
    if (!seated) status = `Round ${hv.round} of ${hv.rounds}: everyone steers in secret`;
    else if (!inPlay) status = `Round ${hv.round} of ${hv.rounds}`;
    else if (myLocked) status = waiting > 0 ? `Locked · waiting for ${waiting} more` : 'Locked · the wind blows';
    else if (hv.round === hv.shiftRound) status = 'Monsoon shift: the high wind blows west now';
    else if (cur?.out) status = `Balloon ${cur.k + 1} relaunches from home. Set the others, then lock in`;
    else status = 'Pick Up, Hold or Down for each balloon, then lock in';
  }
  const infoMine = (
    <p className="tinfo-counts">
      <span>{`🎈 ${hv.cols}-column strip · ${hv.rounds} rounds`}</span>
      <span>{`🌬️ High wind turns west from round ${hv.shiftRound}`}</span>
      {seated && <span>{`🏘️ ${scoreOf(meId)} points`}</span>}
    </p>
  );
  const tips = ['Plan two rounds ahead: the layer you pick now decides where the next wind can take you', 'Low eddies circle the villages: park there to keep scoring', 'Sit nearer than a rival to steal their village, or equally near to jam it', 'Mid winds slide north and south: watch the edges'];
  const placeOf = (id: string) => hv.places[id] ?? 1 + order.filter((o) => scoreOf(o) > scoreOf(id)).length;
  const myColor = seated ? colorOf(meId) : '#f6c453';
  const lockText = myLocked ? '🔒 Locked in' : busy ? 'Locking…' : 'Lock in';
  const share = left === null ? 0 : Math.min(1, (left * 1000) / HAWA_LOCK_MS);
  const marks = hv.seats.map((id) => initialOf(plain(id)));
  const token = (s: number) => (
    <i className="hw-token" style={{ '--pc': hawaColor(s) } as CSSProperties}>
      {marks[s]}
    </i>
  );

  return (
    <main className={cx('table lu-table pt-table pr-wide hw-table', live && 'pt-my-turn')} style={{ '--turn-col': myColor } as CSSProperties}>
      <div className="lu-room hw-room" aria-hidden />
      <div className="hw-layout">
        <aside className={cx('hw-seats', order.length > 3 && 'many', order.length > 4 && 'crowd')}>
          <HawaTeamBar v={hv} />
          {order.map((id, s) => {
            const pl = view.players.find((x) => x.id === id);
            const out = hv.out.includes(id);
            const done = hv.lock.locked.includes(id);
            const place = hv.places[id];
            const got = hv.last?.gained[id];
            const team = hawaTeamOf(hv, hv.seats.indexOf(id));
            const own = hv.ownScores?.[id];
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={plain(id)}
                color={colorOf(id)}
                turn={false}
                mine={id === meId}
                out={out && !hv.over}
                bubble={bubbleOf(id)}
                onTap={pl && id !== meId ? () => base.setTarget(pl.id) : undefined}
                big={scoreOf(id)}
                bigKey={scoreOf(id)}
                label={got !== undefined && !hv.over ? `+${got} last round` : 'points'}
                skin={cx('hw-seat', done && open && 'locked')}
                icon={token(s)}
              >
                <span className="hw-seat-line">
                  {team !== null && own !== undefined && <em className="hw-tag hw-own">{`${TEAM_MARKS[team]} own ${own}`}</em>}
                  {hv.over ? (
                    <em className="hw-tag">{place === 1 ? '🏆 First' : place ? `#${place}` : ''}</em>
                  ) : out ? (
                    <em className="hw-tag">👋 Left</em>
                  ) : open ? (
                    <em key={done ? 'y' : 'n'} className={cx('hw-tick', done && 'on')}>
                      {done ? '✓ Locked' : '… Choosing'}
                    </em>
                  ) : null}
                </span>
              </RailSeat>
            );
          })}
        </aside>
        <div className="hw-mid">
          <div className="hw-boardwrap" ref={boardRef}>
            <div className="hw-frame">
              <HawaBoard v={hv} me={seated ? mySeat : -1} layer={layer} ghosts={ghosts} draft={draft} sel={inPlay ? (cur?.k ?? null) : null} onTap={inPlay ? pick : undefined} />
            </div>
          </div>
          <div className="hw-under">
            <HawaTimeline v={hv} />
            <LayerPick layer={layer} auto={pinLayer === null} onPick={setPinLayer} />
          </div>
          <ol className="hw-log" aria-label="Last rounds">
            {log.length === 0 && <li className="hw-log-empty">{`Arrows: the ${LAYER_NAME[layer].toLowerCase()} wind · rings: who holds a village · gold marks: where your choices land`}</li>}
            {log.map((r) => (
              <li key={r.round}>
                <b>{r.head}</b>
                {r.lines.map((x) => (
                  <span key={x.text} style={{ '--pc': x.seat >= 0 ? hawaColor(x.seat) : '#fff' } as CSSProperties}>
                    {x.text}
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </div>
        <aside className="hw-side">
          <div className="hw-clock">
            <span className="hw-turn">{hv.over ? 'Final strip' : `Round ${hv.round} / ${hv.rounds}`}</span>
            {shiftNow && !hv.over && <span className="hw-west">⇐ West</span>}
            {left !== null && (
              <b className={cx('hw-secs', left <= 3 && 'low')} aria-label={`${left} seconds left`}>
                {`${left}s`}
              </b>
            )}
            {left !== null && <i className="hw-bar" style={{ transform: `scaleX(${share})` }} aria-hidden />}
          </div>
          {inPlay && cur ? (
            <>
              <HawaDock v={hv} seat={mySeat} draft={draft} sel={cur.k} onSel={pick} onChoose={choose} live={live} />
              {open && (
                <button type="button" className={cx('btn primary block hw-lock', myLocked && 'done')} disabled={!live} onClick={() => void lock()}>
                  {lockText}
                </button>
              )}
            </>
          ) : (
            <div className="hw-scores">
              {[...order]
                .sort((a, b) => scoreOf(b) - scoreOf(a))
                .map((id) => (
                  <p key={id} style={{ '--pc': colorOf(id) } as CSSProperties}>
                    <span data-no-translate>{plain(id)}</span>
                    <b>{scoreOf(id)}</b>
                  </p>
                ))}
              <small>{hv.over ? 'Final points' : 'Balloons drift together each round'}</small>
            </div>
          )}
        </aside>
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={live}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your balloons leave the sky; your points stay"
        kickWhat="Their balloons leave the sky; their points stay"
        watchNote="👀 Watching · you'll play next game"
        myIcon={token(Math.max(0, mySeat))}
        youAre={seated ? (myTeam !== null ? { color: TEAM_COLORS[myTeam], name: TEAM_COLOR_NAMES[myTeam] } : { color: myColor, name: HAWA_COLOR_NAMES[mySeat % HAWA_COLOR_NAMES.length] }) : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={(id) => `${scoreOf(id)} points`} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && hawaTeamResult(hv) && <p className="hw-over-team">{hawaTeamResult(hv)}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
