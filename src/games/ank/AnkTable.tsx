// The Ank Nishana table: seats on the left, the chalk slate in the middle, my steps and Lock on the right, a reveal each round
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-ank.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { gameLookOf } from '../../lib/gameLooks';
import { unlockSpeech } from '../../lib/speech';
import type { AnkOp, AnkView } from '../../types';
import type { TableProps } from '../registry';
import { useOverTimer, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { AnkPanel } from './AnkPanel';
import { AnkSlate } from './AnkSlate';
import { EndBoard } from './EndBoard';
import { clockOffset, exactIndex, offText, promptOf, valuesOf } from './lib';
import { RoundBoard, roundPts } from './RoundBoard';
import { ankSfx } from './sounds';
import { useBuild } from './useBuild';

/** one chalk colour for every seat (one look for every seat, up to 5) */
const CHALK = '#8fd8c4';
const GOLD = '#ffd166';

export function AnkTable(props: TableProps) {
  const sv = props.view.plugged?.kind === 'ank' ? props.view.plugged.ank : null;
  if (!sv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Wiping the slate…</p>
      </main>
    );
  }
  return <AnkInner {...props} sv={sv} />;
}

function AnkInner({ view, actions, bubbles, auth, notes = [], sv }: TableProps & { sv: AnkView }) {
  const order = useSeatOrder(view, sv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, name, bubbleOf } = base;
  const offset = useMemo(() => clockOffset(sv.now), [sv.now]);
  const [now, setNow] = useState(() => Date.now() + offset);
  const [busy, setBusy] = useState(false);
  const [hideReveal, setHideReveal] = useState(false);
  const [endSeen, setEndSeen] = useState(false);
  const overTimer = useOverTimer(view, 20_000);
  const final = view.phase === 'over';
  const overReady = final && (overTimer || endSeen || !sv.history.length);
  const people = [...view.players, ...view.leftPlayers];
  const inPlay = view.phase === 'playing' && sv.phase === 'play' && now < sv.endsAt;
  const live = inPlay && !!me && !sv.mine;
  const build = useBuild(sv.nums, sv.round, live, sv.target);
  const left = Math.max(0, Math.ceil((sv.endsAt - now) / 1000));
  const total = Math.max(1, sv.time || (sv.endsAt - sv.startsAt) / 1000);
  const count = Math.max(0, Math.ceil((sv.startsAt - now) / 1000));
  const next = sv.nextAt ? Math.max(0, Math.ceil((sv.nextAt - now) / 1000)) : null;
  const inIds = order.filter((id) => view.players.some((p) => p.id === id));

  // a clock for the time strip and the 3-2-1
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now() + offset), 200);
    return () => window.clearInterval(t);
  }, [offset]);

  // the numbers show; the last 10 seconds tick; time up rings the bell
  const lastLeft = useRef(left);
  useEffect(() => {
    if (sv.phase === 'play' && left !== lastLeft.current && left <= 10 && left > 0 && !sv.mine) ankSfx.tick(left <= 3);
    if (sv.phase === 'play' && lastLeft.current > 0 && left === 0) ankSfx.bell();
    lastLeft.current = left;
  }, [left, sv.phase]);
  useEffect(() => {
    if (sv.phase === 'play') ankSfx.deal();
  }, [sv.phase, sv.round]);

  useEffect(() => setHideReveal(false), [sv.round, sv.phase]);
  useEffect(() => {
    if (view.phase === 'playing') setEndSeen(false);
  }, [view.phase]);

  // one submit at a time, even when a key and a click land together
  const sending = useRef(false);
  const lock = async () => {
    const idx = build.answer;
    if (!live || sending.current) return;
    if (idx === null) return build.fail('Tap numbers to build a sum');
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'ank', move: { type: 'submit', round: sv.round, steps: build.steps, answer: idx } });
    sending.current = false;
    setBusy(false);
    if (!ok) return;
    ankSfx.lock();
    navigator.vibrate?.(20);
    const diff = Math.abs(build.values[idx] - sv.target);
    base.show({ text: 'Locked in!', sub: `${build.values[idx]} · ${offText(diff)}`, tone: diff === 0 ? 'gold' : 'good' });
  };

  // laptops: + − × ÷ keys, Backspace undoes, Enter locks
  const keys = useRef({ build, lock });
  keys.current = { build, lock };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      const ops: Record<string, AnkOp> = { '+': '+', '-': '-', '*': '*', x: '*', X: '*', '/': '/' };
      const k = keys.current;
      if (ops[e.key]) k.build.tapOp(ops[e.key]);
      else if (e.key === 'Backspace') k.build.undo();
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) void k.lock();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // after locking (or on a reload) the slate shows my locked steps
  const shownSteps = sv.mine ? sv.mine.steps : build.steps;
  const shownValues = sv.mine ? valuesOf(sv.nums, sv.mine.steps) : build.values;
  const shownUsed = useMemo(() => new Set(shownSteps.flatMap((s) => [s.a, s.b])), [shownSteps]);
  const exact = sv.phase === 'play' ? exactIndex(shownValues, shownUsed, sv.target) : null;
  const prompt = me && sv.phase === 'play' ? promptOf({ live, locked: !!sv.mine, pick: build.pick, op: build.op, steps: build.steps.length, exact: exact !== null }) : '';

  let status = '';
  if (view.phase === 'playing') {
    if (sv.phase === 'countdown') status = `Round ${sv.round} of ${sv.rounds} · get ready`;
    else if (sv.phase === 'play') status = !me ? `Round ${sv.round} of ${sv.rounds}` : sv.mine ? 'Locked in · waiting for the others' : `Hit ${sv.target}: build a sum`;
    else if (sv.phase === 'reveal') status = `Round ${sv.round} results`;
  }
  const infoMine = me && (
    <p className="tinfo-counts">
      <span>{`🏆 ${sv.scores[view.meId] ?? 0} points in all`}</span>
      <span>{`🎯 ${sv.exacts[view.meId] ?? 0} exact answers`}</span>
      <span>{`⏱️ ${sv.time}s a round · ${sv.rounds} rounds`}</span>
    </p>
  );
  const tips = ['Each number once; whole numbers only, never below zero', 'Close counts: within 5 is 7 points, within 10 is 5', 'The first exact answer gets +1'];
  const rank = (id: string) => 1 + order.filter((o) => (sv.scores[o] ?? 0) > (sv.scores[id] ?? 0)).length;
  const placeOf = (id: string) => sv.places[id] ?? rank(id);
  const showReveal = !!sv.reveal && !final && sv.phase === 'reveal' && !hideReveal;
  const showEnd = final && !overReady && sv.history.length > 0;
  const seatLine = (id: string) => {
    if (sv.phase === 'play') return sv.locked[id] ? '🔒 Locked' : '✏️ Working';
    if ((sv.phase === 'reveal' || sv.phase === 'over') && sv.reveal) return `+${roundPts(sv.reveal.answers[id])} this round`;
    return '';
  };

  return (
    <main className={cx('table lu-table pt-table pr-wide ak-table', live && 'pt-my-turn', order.length > 3 && 'many', order.length > 5 && 'crowd')} style={{ ['--turn-col' as string]: GOLD } as CSSProperties}>
      <div className="lu-room ak-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="lu-plane pt-plane">
          <AnkSlate
            round={sv.round}
            rounds={sv.rounds}
            phase={sv.phase}
            target={sv.target}
            count={count}
            share={Math.min(1, left / total)}
            left={left}
            live={live}
            locked={!!sv.mine}
            steps={shownSteps}
            values={shownValues}
            used={shownUsed}
            pick={sv.mine ? null : build.pick}
            op={sv.mine ? null : build.op}
            give={sv.mine ? sv.mine.answer : build.give}
            exact={exact}
            hit={build.hit}
            prompt={prompt}
            oops={sv.mine ? null : build.oops}
            onTile={build.tapTile}
            onHold={build.hold}
            onOp={build.tapOp}
            look={gameLookOf(view.players, 'ank', view.meId).tiles}
          />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const line = seatLine(id);
          return {
            id,
            corner: 'tl',
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={id === view.meId ? GOLD : CHALK}
                turn={false}
                mine={id === view.meId}
                out={!pl}
                bubble={bubbleOf(id)}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={sv.scores[id] ?? 0}
                bigKey={sv.scores[id] ?? 0}
                label="points"
                skin={cx('ak-seat', sv.phase === 'play' && sv.locked[id] && 'locked')}
              >
                {line && (
                  <span key={line} className="ak-seat-line">
                    {line}
                  </span>
                )}
              </RailSeat>
            ),
          };
        })}
      />
      <AnkPanel
        watching={!me}
        phase={sv.phase}
        live={live}
        busy={busy}
        target={sv.target}
        steps={build.steps}
        values={shownValues}
        answer={build.answer}
        mine={sv.mine}
        ids={inIds.length ? inIds : order}
        locked={sv.locked}
        meId={view.meId}
        name={name}
        onUndo={build.undo}
        onClear={build.clear}
        onLock={() => void lock()}
      />
      {showReveal && sv.reveal && <RoundBoard r={sv.reveal} rounds={sv.rounds} ids={order} meId={view.meId} name={name} totals={sv.scores} next={next} fresh onClose={() => setHideReveal(true)} />}
      {showEnd && <EndBoard sv={sv} ids={order} meId={view.meId} name={name} placeOf={placeOf} onNext={() => setEndSeen(true)} />}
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
        leaveWhat="Your points so far are lost"
        kickWhat="Their points so far are lost"
        watchNote="👀 Watching · you'll play next game"
        youAre={{ color: GOLD, name: 'Gold' }}
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={placeOf}
              colorOf={(id) => (id === view.meId ? GOLD : CHALK)}
              // 5 to 8 steps are narrow: points only
              line={(id) => (order.length > 4 ? `${sv.scores[id] ?? 0} points` : `${sv.scores[id] ?? 0} points · ${sv.exacts[id] ?? 0} exact`)}
              onNext={() => base.setOverSeen(true)}
            />
          )
        }
      />
    </main>
  );
}
