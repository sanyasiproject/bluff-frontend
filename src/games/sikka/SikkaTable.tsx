// The Sikka Line table: a wooden coin stand filling the height, player cards on the rails, tap a column to drop
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-sikka.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { PARTY_COLORS_8, sikkaDropRow, type SikkaView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { colorName } from '../turnkit/ColorMark';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { coinLead, coinOwners, useCoinLooks } from './designs';
import { wasBlock, winningCols } from './lib';
import { SikkaBoard, sikkaFallMs, sikkaRatio } from './SikkaBoard';
import { SikkaRecap } from './SikkaRecap';
import { sikkaSfx } from './sounds';

export function SikkaTable(props: TableProps) {
  const sv = props.view.plugged?.kind === 'sikka' ? props.view.plugged.sikka : null;
  if (!sv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting up the coin stand…</p>
      </main>
    );
  }
  return <SikkaInner {...props} sv={sv} />;
}

function SikkaInner({ view, actions, bubbles, auth, notes = [], sv }: TableProps & { sv: SikkaView }) {
  const order = useSeatOrder(view, sv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const myTurn = playing && sv.turnId === view.meId && !!me;
  const people = [...view.players, ...view.leftPlayers];
  const colorIdx = (id: string | null | undefined) => sv.colors[sv.seats.indexOf(id ?? '')] ?? 0;
  const colorOf = (id: string | null | undefined) => PARTY_COLORS_8[colorIdx(id) % PARTY_COLORS_8.length];
  const partnerOf = (id: string) => sv.teams?.find((t) => t.includes(id))?.find((x) => x !== id) ?? null;
  const best = (id: string) => sv.best[id] ?? 0;
  const together = (ids: string[]) => ids.map(name).join(' & ');
  // each player's own coin design (seen by everyone); the colour and its mark never change
  const pickOf = useCoinLooks(view.players);
  // in Jodi a team's coins all wear its first partner's design, so every phone shows the same
  const lookOf = (id: string | null | undefined) => pickOf(coinLead(sv, id));
  const cellLooks = coinOwners(sv).map((id) => (id ? lookOf(id) : undefined));

  // each coin: a rattle down the slot and a clink; then a block, a threat or the winning line
  const lastSeq = useRef(sv.last?.seq ?? null);
  useEffect(() => {
    const last = sv.last;
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    const fallMs = sikkaFallMs(last.row);
    sikkaSfx.fall(last.row + 1);
    tm.later(() => sikkaSfx.land(), fallMs * 0.6);
    const mine = last.playerId === view.meId || partnerOf(view.meId) === last.playerId;
    if (sv.winners.length && sv.win) {
      const iWon = sv.winners.includes(view.meId);
      tm.later(() => sikkaSfx.win(), fallMs);
      tm.later(() => confettiAt(boardRef.current?.querySelector('.sk-coin.fresh') ?? boardRef.current, { count: 60, spread: 1 }), fallMs + 300);
      const them = sv.winners.length > 1 ? `${together(sv.winners)} line up` : `${together(sv.winners)} lines up`;
      show({ text: iWon ? `You line up ${sv.win.length}!` : `${them} ${sv.win.length}!`, tone: iWon ? 'gold' : 'info' }, fallMs + 200);
      navigator.vibrate?.([30, 40, 30]);
      return;
    }
    if (sv.draw) return show({ text: "The board is full. It's a draw", tone: 'info' }, fallMs);
    if (sv.winners.length) {
      const iWon = sv.winners.includes(view.meId);
      return show({ text: 'The board is full', sub: iWon ? 'You win with the longest line' : `${together(sv.winners)} wins with the longest line`, tone: iWon ? 'gold' : 'info' }, fallMs);
    }
    if (view.phase !== 'playing') return;
    if (wasBlock(sv)) {
      tm.later(() => sikkaSfx.block(), fallMs);
      show({ text: last.playerId === view.meId ? 'Nice block!' : `${name(last.playerId)} blocked a line`, tone: mine ? 'good' : 'info' }, fallMs);
      return;
    }
    // the coin left its colour one drop from a line: warn the others
    const col = colorIdx(last.playerId);
    if (me && col !== colorIdx(view.meId) && winningCols(sv.cells, sv.cols, sv.rows, sv.line, col).length) {
      tm.later(() => sikkaSfx.threat(), fallMs);
      show({ text: `${name(last.playerId)} can line up ${sv.line}!`, sub: 'Block it!', tone: 'red' }, fallMs);
    }
  }, [sv.last?.seq]);

  useEffect(() => {
    if (myTurn) sfx.turn();
  }, [myTurn]);

  const drop = async (col: number) => {
    if (!myTurn || busy) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'sikka', move: { type: 'drop', col } });
    setBusy(false);
  };
  const onFull = () => {
    sikkaSfx.full();
    actions.toast('That column is full');
  };

  const myPartner = me ? partnerOf(view.meId) : null;
  // on my turn: the holes where a rival lines up next drop, ringed orange
  const threats = myTurn
    ? [...new Set(sv.colors)]
        .filter((c) => c !== colorIdx(view.meId))
        .flatMap((c) => winningCols(sv.cells, sv.cols, sv.rows, sv.line, c))
        .map((c) => sikkaDropRow(sv.cells, sv.cols, sv.rows, c) * sv.cols + c)
    : [];
  let status = '';
  if (playing && sv.turnId) status = myTurn ? (threats.length ? 'Your turn: block the orange ring' : 'Your turn: drop a coin') : sv.turnId === myPartner ? `${name(sv.turnId)}'s turn (your team)` : `${name(sv.turnId)}'s turn`;
  const infoMine = me && (
    <div className="sk-info">
      <p className="tinfo-counts">
        <span>{`📏 Your longest line: ${best(view.meId)}`}</span>
        <span>{`🎯 Line up ${sv.line} to win`}</span>
        <span>{`🪙 ${sv.moves} coins on a ${sv.cols} × ${sv.rows} board`}</span>
        {myPartner && <span>{`🤝 Your team: ${together([view.meId, myPartner])}`}</span>}
      </p>
    </div>
  );
  const tips = [`Line up ${sv.line} across, down or diagonally to win`, 'The middle columns make the most lines', "Don't drop right under a rival's winning spot"];
  const winners = sv.winners;
  const placeOf = (id: string) => sv.places[id] ?? (winners.includes(id) ? 1 : 2);
  const ratio = sikkaRatio(sv.cols, sv.rows);
  const mineIdx = colorIdx(view.meId);
  // the longest line as lit coins out of the line length
  const pips = (id: string) => (
    <span className={cx('sk-pips', best(id) >= sv.line - 1 && 'near')} role="img" aria-label={`Longest line ${best(id)} of ${sv.line}`}>
      {Array.from({ length: sv.line }, (_, k) => (
        <i key={k} className={k < best(id) ? 'on' : undefined} />
      ))}
    </span>
  );
  const coinIcon = (id: string) => {
    const look = lookOf(id);
    return <i className={cx('sk-chip-coin', look !== 'plain' && look)} style={{ ['--c' as string]: colorOf(id) } as CSSProperties} />;
  };

  return (
    <main
      className={cx('table lu-table pt-table pr-wide sk-table', myTurn && 'pt-my-turn')}
      style={{ ['--turn-col' as string]: sv.turnId ? colorOf(sv.turnId) : '#fff', ['--sk-ratio' as string]: ratio } as CSSProperties}
    >
      <div className="lu-room sk-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="lu-plane pt-plane">
          <div ref={boardRef} className="sk-stand">
            <SikkaBoard
              cols={sv.cols}
              rows={sv.rows}
              cells={sv.cells}
              palette={PARTY_COLORS_8}
              looks={cellLooks}
              myLook={lookOf(view.meId)}
              last={sv.last ? { seq: sv.last.seq, col: sv.last.col, row: sv.last.row } : null}
              win={sv.win}
              live={myTurn && !busy}
              myColor={mineIdx}
              threats={[...new Set(threats)]}
              onDrop={(c) => void drop(c)}
              onFull={onFull}
            />
          </div>
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const partner = partnerOf(id);
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === sv.turnId}
                mine={id === view.meId}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={best(id)}
                bigKey={best(id)}
                label={pips(id)}
                skin="sk-seat"
                turnText="Thinking"
                chip
                icon={coinIcon(id)}
              >
                {partner && <span className="sk-partner" data-no-translate>{`🤝 ${name(partner)}`}</span>}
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
        leaveWhat={myPartner ? 'Your team loses the game' : 'Your coins stay on the board'}
        kickWhat="Their coins stay on the board"
        watchNote="👀 Watching · you'll play next game"
        myIcon={coinIcon(view.meId)}
        youAre={{ color: colorOf(view.meId), name: colorName(colorOf(view.meId)) }}
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={placeOf}
              colorOf={colorOf}
              line={(id) => (sv.draw ? 'draw' : winners.includes(id) && sv.win ? `${sv.win.length} in a row` : `longest line ${best(id)}`)}
              onNext={() => base.setOverSeen(true)}
            >
              <SikkaRecap sv={sv} names={together} looks={cellLooks} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
