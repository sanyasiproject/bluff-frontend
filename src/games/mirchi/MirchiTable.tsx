// The Mirchi Maidan table (Wide): players on the left, the chilli field on a walnut frame in the middle, my orders on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-mirchi.css';
import { useRef, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { unlockSpeech } from '../../lib/speech';
import type { MirchiMoveInput, MirchiView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { MirchiControls, MirchiMine } from './Controls';
import { ChilliIcon, Field } from './Field';
import { duoOf, plantable, seatColor, seatColorName } from './logic';
import { useMirchi } from './useMirchi';

export function MirchiTable(props: TableProps) {
  const mv = props.view.plugged?.kind === 'mirchi' ? props.view.plugged.mirchi : null;
  if (!mv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Ploughing the field…</p>
      </main>
    );
  }
  return <MirchiInner {...props} mv={mv} />;
}

function MirchiInner({ view, actions, bubbles, auth, notes = [], mv }: TableProps & { mv: MirchiView }) {
  const order = useSeatOrder(view, mv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { name } = base;
  const people = [...view.players, ...view.leftPlayers];
  const meId = view.meId;
  const boardRef = useRef<HTMLDivElement>(null);
  // the last reveal stays a moment before the podium
  const overReady = useOverReady(view, 2600);
  const send = (move: MirchiMoveInput) => {
    unlockSpeech();
    return actions.gameMove({ kind: 'mirchi', move });
  };
  const s = useMirchi(view, mv, send, (id) => name(id));
  // 2v2: diggers, burnt pods and seats take their team's colour
  const duo = duoOf(mv, meId);
  const colorOf = (seat: number) => duo.paint(mv.seats[seat], seatColor(seat));
  const colorById = (id: string) => colorOf(mv.seats.indexOf(id));
  const myColor = s.seat >= 0 ? colorOf(s.seat) : '#f6c453';
  const choosing = s.live && !s.locked;
  const allowed = s.live && !s.locked && mv.phase === 'plant' ? new Set(mv.open.flatMap((_, i) => (plantable(mv, i) ? [i] : []))) : null;
  const placeOf = (id: string) => mv.places[id] ?? order.length;
  const roundText = mv.phase === 'plant' ? 'Planting' : `Round ${mv.round} of ${mv.rounds}`;
  const infoMine = (
    <div className="mz-info">
      <p className="tinfo-counts">
        <span>{`🌶️ ${roundText}`}</span>
        <span>{`🔥 ${mv.burnt.length} chillies burnt`}</span>
      </p>
    </div>
  );
  const tips = ['Numbers count every chilli touching the cell', 'Gold cells never hide a chilli', 'Carry baskets home before the last round', 'A pickup on the home row looks like a wait', 'Numbers never change: late chillies stay hidden'];
  return (
    <main className={cx('table lu-table pt-table pr-wide mz-table', choosing && 'pt-my-turn')} style={{ '--turn-col': myColor } as CSSProperties}>
      <div className="lu-room mz-room" aria-hidden />
      <div className="mz-layout">
        <aside className="mz-seats">
          {order.map((id) => {
            const seat = mv.seats.indexOf(id);
            const pl = view.players.find((x) => x.id === id);
            const mine = id === meId;
            const out = mv.out.includes(id);
            const place = mv.places[id];
            const carried = mv.diggers.filter((d) => d.seat === seat).reduce((a, d) => a + d.carry, 0);
            const big = mv.over ? (place ? (MEDALS[place - 1] ?? `${place}th`) : '–') : out ? '👋' : mv.scores[id] ?? 0;
            const locked = mv.lock.locked.includes(id);
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(seat)}
                turn={false}
                mine={mine}
                out={out && !mv.over}
                bubble={base.bubbleOf(id)}
                onTap={pl && !mine ? () => base.setTarget(pl.id) : undefined}
                big={big}
                bigKey={String(big)}
                label={mv.over ? undefined : out ? 'out' : duo.on ? 'team' : 'points'}
                skin="mz-seat"
                chip={order.length < 4}
                chipName={duo.chip(id) ?? seatColorName(seat)}
              >
                {!mv.over && !out && (
                  <span className="mz-seatrow">
                    {duo.on && <em className="mz-own">{`${duo.mark(id)} own ${duo.own(id) ?? 0}`}</em>}
                    {/* 2v2: the own tag shares the line, so just the mark */}
                    <em className={cx('mz-tick', !locked && 'wait')} aria-label={duo.on ? (locked ? 'Locked' : 'Choosing') : undefined}>
                      {duo.on ? (locked ? '✓' : '…') : locked ? '✓ Locked' : '… Choosing'}
                    </em>
                    {carried > 0 && <span>{`🧺 ${carried}`}</span>}
                  </span>
                )}
              </RailSeat>
            );
          })}
        </aside>
        <div className="mz-board" ref={boardRef}>
          <Field
            v={mv}
            colorOf={colorOf}
            mySeat={s.seated ? s.seat : -1}
            picks={s.picks}
            sel={s.live && mv.phase === 'play' ? s.sel : null}
            hot={s.hot}
            plantMode={s.plantMode}
            orders={s.seated && mv.phase === 'play' ? s.orders : undefined}
            fresh={s.fresh}
            allowed={allowed}
            onCell={s.live ? s.tapCell : undefined}
            label="Chilli field: home row at the bottom"
          />
        </div>
        <aside className="mz-side">
          <p className="mz-round">
            <ChilliIcon size={16} />
            <b>{roundText}</b>
          </p>
          {duo.banner && <p className="mz-teams">{duo.banner}</p>}
          {s.toast && <p key={s.toast.key} className={cx('mz-toast', s.toast.tone)}>{s.toast.text}</p>}
          {s.seated && !mv.over && <MirchiMine v={mv} meId={meId} />}
          <MirchiControls v={mv} s={s} color={myColor} />
          {s.log.length > 0 && (
            <ul className="mz-log">
              {s.log.slice(0, 3).map((l, i) => (
                <li key={`${i}-${l}`}>{l}</li>
              ))}
            </ul>
          )}
        </aside>
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={s.status}
        mine={choosing}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your diggers stop and your points stay"
        kickWhat="Their diggers stop and their points stay"
        watchNote="👀 Watching · you'll play next game"
        youAre={s.seat >= 0 ? { color: myColor, name: duo.chip(meId) ?? seatColorName(s.seat) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorById} line={(id) => (mv.out.includes(id) ? 'Left the game' : duo.on ? `${duo.mark(id)} own ${duo.own(id) ?? 0} points` : `${mv.scores[id] ?? 0} points`)} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && (
                <div>
                  {duo.endLine && <p className="mz-over-line">{`${duo.endLine} · ${duo.banner}`}</p>}
                  <p className="mz-over-line">{`🔥 ${mv.burnt.length} chillies burnt in ${mv.rounds} rounds`}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
