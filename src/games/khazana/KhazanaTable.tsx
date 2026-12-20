// The Khazana Khoj table: hunters' cards on the left, the hex map in the middle, my secret tip and my actions on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-khazana-map.css';
import '../../styles/land-khazana.css';
import '../../styles/land-khazana-ui.css';
import '../../styles/land-khazana-tips.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { useTimeouts } from '../../lib/useTimeouts';
import { KHAZANA_DRIVE, KHAZANA_REACH, type KhazanaMoveInput, type KhazanaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { CellCard, JeepIcon, Legend, MarkIcon, TipCard } from './bits';
import { digBlock, dist, driveCells, leakCells, makeAllows, mapKey, markOf, optionsOf, reachCells, spotsFor } from './hex';
import { KhazanaMap } from './KhazanaMap';
import { TipsSheet } from './KhazanaParts';
import { khazanaSfx } from './sounds';

export function KhazanaTable(props: TableProps) {
  const kv = props.view.plugged?.kind === 'khazana' ? props.view.plugged.khazana : null;
  if (!kv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Unrolling the map…</p>
      </main>
    );
  }
  return <KhazanaInner {...props} kv={kv} />;
}

function KhazanaInner({ view, actions, bubbles, auth, notes = [], kv }: TableProps & { kv: KhazanaView }) {
  const order = useSeatOrder(view, kv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, bubbleOf, show } = base;
  const turnEndsAt = useTurnEndsAt(view);
  // the final map and the chest stay a moment before the podium
  const overReady = useOverHold(view, false, 3800);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const stuck = kv.stuck ?? [];
  const seated = !!me && kv.seats.includes(meId);
  const myJeep = kv.jeeps[meId] ?? -1;
  const hunting = seated && myJeep >= 0 && !kv.over;
  const myTurn = playing && hunting && kv.turnId === meId;
  const [busy, setBusy] = useState(false);
  const live = myTurn && !busy;
  const acting = live && kv.step === 'act';
  const leaking = live && kv.step === 'leak';
  const allows = useMemo(() => makeAllows(kv), [mapKey(kv)]);

  const [plan, setPlan] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  // the leak: a second tap on the picked cell places the cube only with "Tap again to place" on
  const [again] = useTapAgainToPlace();
  const [driving, setDriving] = useState(false);
  const [askOf, setAskOf] = useState<string | null>(null);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [dust, setDust] = useState<{ cell: number; key: number } | null>(null);
  const [burst, setBurst] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);

  // a new turn or step starts clean
  const stepKey = `${myTurn}|${kv.step}|${kv.turnId}`;
  const prevStep = useRef(stepKey);
  useEffect(() => {
    if (prevStep.current === stepKey) return;
    prevStep.current = stepKey;
    setPlan(null);
    setDriving(false);
    if (myTurn || kv.turnId === null) setSel(null);
  }, [stepKey]);

  const from = plan ?? myJeep;
  const driveSet = useMemo(() => new Set(acting && myJeep >= 0 ? driveCells(myJeep) : []), [acting, myJeep]);
  const reachSet = useMemo(() => new Set(acting && from >= 0 ? reachCells(from) : []), [acting, from]);
  const leakSet = useMemo(() => new Set(leaking ? leakCells(kv, allows, meId) : []), [leaking, kv.marks, allows, meId]);
  const possible = useMemo(() => (kv.possible ? new Set(kv.possible) : null), [kv.possible]);
  const rivals = kv.seats.filter((id) => id !== meId && kv.jeeps[id] !== undefined);
  const far = acting && sel !== null && dist(from, sel) > KHAZANA_REACH;
  const spots = far && sel !== null && dist(myJeep, sel) <= KHAZANA_DRIVE + KHAZANA_REACH ? spotsFor(myJeep, sel) : [];
  const spotSet = driving ? driveSet : spots.length ? new Set(spots) : undefined;

  // what's allowed on the picked cell, and why not
  const askable = sel === null ? [] : rivals.filter((id) => !markOf(kv, id, sel));
  const reachWhy = sel === null || !far ? null : spots.length ? 'Drive closer first' : 'Out of reach this turn';
  const askWhy = sel === null ? null : (reachWhy ?? (askable.length === 0 ? 'Everyone answered here' : null));
  const digWhy = sel === null ? null : (reachWhy ?? digBlock(kv, allows, sel));
  const target = askOf && askable.includes(askOf) ? askOf : (askable[0] ?? null);
  const leakWhy = sel === null || !leaking || leakSet.has(sel) ? null : kv.myTip && allows(kv.myTip.id, sel) ? 'Your tip allows this cell' : 'You have a mark here';
  const tipsFit = (id: string) => optionsOf(kv, allows, id).length;
  const plainName = (id: string) => people.find((p) => p.id === id)?.name ?? 'Someone';
  const whose = (id: string | null) => (id === meId ? 'Your' : `${name(id)}'s`);

  // each move: its sound, a banner when it's about me, dust when a dig fails
  const seenSeq = useRef(kv.last?.seq ?? 0);
  useEffect(() => {
    const l = kv.last;
    if (!l || l.seq === seenSeq.current) return;
    seenSeq.current = l.seq;
    const mine = l.playerId === meId;
    if (l.type === 'ask') {
      khazanaSfx.ask();
      tm.later(() => (l.answer === 'yes' ? khazanaSfx.yes() : khazanaSfx.no()), 300);
      if (mine) show({ text: `${name(l.of)} says ${l.answer}`, sub: l.answer === 'no' ? 'Now give away a no cube of your own' : undefined, tone: l.answer === 'yes' ? 'good' : 'red' }, 300, 1800);
      else if (l.of === meId) show({ text: `${name(l.playerId)} asked you`, sub: l.answer === 'yes' ? 'Your tip says yes there' : 'Your tip says no there', tone: 'info' }, 300, 1500);
    } else if (l.type === 'dig') {
      khazanaSfx.dig();
      if (!l.found) {
        tm.later(() => {
          setDust({ cell: l.cell, key: l.seq });
          khazanaSfx.fail();
        }, 380);
        tm.later(() => khazanaSfx.stuck(), 1100);
        tm.later(() => setDust(null), 1900);
        if (mine) show({ text: 'No khazana here', sub: `${whose(l.stoppedBy)} tip says no · Your jeep is stuck for a turn`, tone: 'red' }, 450, 2400);
        else show({ text: `${name(l.playerId)} dug and found nothing`, sub: `${whose(l.stoppedBy)} tip says no`, tone: 'info' }, 450, 1800);
      }
    } else khazanaSfx.leak();
    if (l.auto && mine) actions.toast("Time's up: a move was made for you");
  }, [kv.last?.seq]);

  // my turn starts
  useEffect(() => {
    if (!myTurn || kv.step !== 'act') return;
    sfx.turn();
    show({ text: 'Your turn', sub: 'Drive, then ask or dig', tone: 'good' }, 700, 1300);
  }, [myTurn, kv.step]);

  // the end: the chest bursts out where it was dug; confetti for the finder
  const hadTreasure = useRef(kv.treasure !== null);
  useEffect(() => {
    const before = hadTreasure.current;
    hadTreasure.current = kv.treasure !== null;
    if (!kv.over || view.stopped) return;
    const found = kv.last?.type === 'dig' && kv.last.found;
    if (found && !before) {
      setBurst(true);
      tm.later(() => khazanaSfx.found(), 350);
      if (!reducedMotion()) tm.later(() => confettiAt(boardRef.current?.querySelector('.kz-treasure') ?? boardRef.current, { count: kv.winner === meId ? 80 : 40, spread: 1.2 }), 550);
    }
    if (before) return;
    if (kv.winner && found) show({ text: `${name(kv.winner)} found the khazana! 💰`, tone: kv.winner === meId ? 'gold' : 'info' }, 700, 2400);
    else if (kv.winner) show({ text: `${name(kv.winner)} wins 🎉`, tone: kv.winner === meId ? 'gold' : 'info' }, 500, 2000);
    else show({ text: 'Nobody found the khazana', sub: 'The chest shows where it was', tone: 'info' }, 500, 2400);
  }, [kv.over, kv.treasure]);

  const send = async (move: KhazanaMoveInput) => {
    unlockSpeech();
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'khazana', move });
    setBusy(false);
    if (ok) {
      setSel(null);
      setPlan(null);
      setDriving(false);
    }
  };
  const jeepArg = plan !== null && plan !== myJeep ? { jeep: plan } : {};
  const ask = (of: string) => {
    if (sel === null || askWhy || busy || !askable.includes(of)) return;
    setAskOf(of);
    void send({ type: 'ask', cell: sel, of, ...jeepArg });
  };
  const dig = () => {
    if (sel === null || digWhy || busy) return;
    void send({ type: 'dig', cell: sel, ...jeepArg });
  };
  const leak = (cell: number) => {
    if (!leakSet.has(cell) || busy) return;
    void send({ type: 'leak', cell });
  };
  const drive = (cell: number) => {
    setPlan(cell === myJeep ? null : cell);
    setDriving(false);
    khazanaSfx.drive();
  };
  const tap = (cell: number) => {
    unlockSpeech();
    if (leaking) {
      if (sel === cell && leakSet.has(cell)) return again ? leak(cell) : undefined;
      if (!leakSet.has(cell)) khazanaSfx.nope();
      return setSel(cell);
    }
    // the faded jeep where mine started: back there
    if (acting && plan !== null && cell === myJeep && !driving) return drive(cell);
    if (acting && spotSet?.has(cell) && (driving || far)) return drive(cell);
    if (driving) setDriving(false);
    setSel(sel === cell ? null : cell);
  };

  // a short note on the picked cell
  const noteOf = (cell: number): [string, 'good' | 'bad' | ''] => {
    if (kv.treasure === cell) return ['💰 The khazana is here', 'good'];
    if (kv.over) return ['', ''];
    if (kv.marks.some((k) => k.cell === cell && k.kind === 'no')) return ['A no cube rules it out', 'bad'];
    if (kv.myTip && !allows(kv.myTip.id, cell)) return ['Your tip rules it out', 'bad'];
    if (possible?.has(cell)) return ['Still possible for you', 'good'];
    if (possible) return ['The marks rule it out', 'bad'];
    return ['Your tip allows it', ''];
  };
  const last = kv.last;
  const lastLine = !last
    ? ''
    : last.type === 'ask'
      ? `${name(last.playerId)} asked ${name(last.of)}: ${last.answer}`
      : last.type === 'dig'
        ? last.found
          ? `${name(last.playerId)} dug up the khazana`
          : `${name(last.playerId)} dug: ${whose(last.stoppedBy)} tip says no`
        : `${name(last.playerId)} gave away a no cube`;

  let status = '';
  if (playing && kv.turnId) {
    if (myTurn) status = kv.step === 'act' ? 'Your turn: drive, then ask or dig' : 'Place a no cube on a glowing cell';
    else status = kv.step === 'act' ? `${name(kv.turnId)} is hunting` : `${name(kv.turnId)} is placing a no cube`;
  }
  const infoMine = (
    <div className="kz-info">
      <p className="tinfo-counts">
        <span>{`📜 ${kv.tipPool.length} tips in this game`}</span>
        <span>{`🔁 ${kv.moves} moves played`}</span>
        {hunting && possible && <span>{`🎯 ${possible.size} cells still possible for you`}</span>}
      </p>
    </div>
  );
  const tips = ['Ask about cells that split a rival’s possible tips', 'A rival’s no rules out every tip that says yes there', 'Give away your no cube where it tells the least', 'Dig only where every tip you can work out fits'];
  const placeOf = (id: string) => kv.places[id] ?? (id === kv.winner ? 1 : order.length);
  const overLine = (id: string) => kv.tips?.[id]?.text ?? (leftIds.includes(id) ? 'Left the game' : '');
  const color = seated ? colorOf(meId) : '#f6c453';
  const cellCard = (cell: number) => {
    const [note, tone] = noteOf(cell);
    return <CellCard map={kv} cell={cell} marks={kv.marks} colorOf={colorOf} nameOf={plainName} note={note || undefined} tone={tone} />;
  };

  let body;
  if (kv.over) {
    body = (
      <div className="kz-endtips">
        <p className="kz-hint">{kv.treasure !== null ? '💰 Everyone’s tips fit only the chest' : 'Everyone’s tips'}</p>
        {kv.seats.map((id) => (
          <p key={id} className="kz-endtip" style={{ '--pc': colorOf(id) } as CSSProperties}>
            <JeepIcon color={colorOf(id)} size={22} />
            <span>
              <b data-no-translate>{plainName(id)}</b>
              <small>{kv.tips?.[id]?.text ?? '?'}</small>
            </span>
          </p>
        ))}
      </div>
    );
  } else if (leaking) {
    body = (
      <>
        <p className="kz-hint">{sel !== null && !leakWhy ? (again ? 'Tap it again or press the button' : 'Press the button to place it') : 'Your tip rules out the glowing cells. Pick one for your no cube'}</p>
        {sel !== null && cellCard(sel)}
        <button type="button" className="btn primary block kz-go" disabled={sel === null || !!leakWhy || busy} onClick={() => sel !== null && leak(sel)}>
          Place my no cube here
        </button>
        {leakWhy && <small className="kz-why">{leakWhy}</small>}
      </>
    );
  } else if (acting) {
    body = (
      <>
        {sel === null ? (
          <>
            <p className="kz-hint">{driving ? 'Tap a dashed cell to drive there' : plan !== null ? 'Tap a cell near your jeep. Tap the faded jeep to stay put' : 'Tap a cell within 2 steps of your jeep'}</p>
            <div className="kz-drive-row">
              <button type="button" className={cx('kz-mini', driving && 'on')} aria-pressed={driving} onClick={() => setDriving(!driving)}>
                {driving ? '✓ Done' : '🚙 Drive first'}
              </button>
              {plan !== null && (
                <button type="button" className="kz-mini" onClick={() => setPlan(null)}>
                  ↩ Stay
                </button>
              )}
            </div>
          </>
        ) : (
          cellCard(sel)
        )}
        {sel !== null && far && (
          <>
            <p className="kz-hint">{spots.length ? 'Too far. Tap a glowing jeep spot to drive closer' : 'Too far to reach this turn'}</p>
            {spots.length > 0 && (
              <button type="button" className="btn primary block kz-go" onClick={() => drive(spots[0])}>
                🚙 Drive closer
              </button>
            )}
          </>
        )}
        {sel !== null && !far && (
          <>
            <div className="kz-chips" role="group" aria-label="Who to ask" data-n={rivals.length} style={{ '--kz-cols': Math.min(4, Math.ceil(rivals.length / 2)) } as CSSProperties}>
              {rivals.map((id) => {
                const done = !!markOf(kv, id, sel);
                return (
                  <button key={id} type="button" className={cx('kz-chip', id === target && 'on')} style={{ '--pc': colorOf(id) } as CSSProperties} disabled={done || busy} onClick={() => ask(id)}>
                    <small>{done ? 'Answered' : 'Ask'}</small>
                    <span>
                      <JeepIcon color={colorOf(id)} size={18} />
                      <b data-no-translate>{plainName(id)}</b>
                    </span>
                  </button>
                );
              })}
            </div>
            <button type="button" className="btn block kz-go kz-dig" disabled={!!digWhy || busy} onClick={dig}>
              ⛏️ Dig here
            </button>
            {digWhy && <small className="kz-why">{digWhy}</small>}
          </>
        )}
      </>
    );
  } else {
    body = (
      <>
        {hunting && stuck.includes(meId) && <p className="kz-hint warn">🛞 Your jeep is stuck: you miss your next turn</p>}
        {sel !== null ? cellCard(sel) : <p className="kz-hint">{seated ? 'Tap any cell to see its marks' : 'Tips stay secret till the end'}</p>}
        {lastLine && <p className="kz-lastline">{lastLine}</p>}
      </>
    );
  }

  return (
    <main className={cx('table lu-table pt-table pr-wide kz-table', order.length >= 5 && 'kz-crowd', myTurn && 'pt-my-turn', leaking && 'kz-leaking')} style={{ '--turn-col': kv.turnId ? colorOf(kv.turnId) : '#f6c453' } as CSSProperties}>
      <div className="lu-room kz-room" aria-hidden />
      <div className="kz-layout">
        <aside className={cx('kz-seats', order.length >= 5 && 'kz-many')} data-n={order.length}>
          {order.map((id) => {
            const pl = view.players.find((x) => x.id === id);
            const mine = id === meId;
            const out = kv.jeeps[id] === undefined;
            const turn = playing && kv.turnId === id;
            const place = kv.places[id];
            const yes = kv.marks.filter((k) => k.playerId === id && k.kind === 'yes').length;
            const no = kv.marks.filter((k) => k.playerId === id && k.kind === 'no').length;
            const big = kv.over ? (place ? (MEDALS[place - 1] ?? `${place}th`) : '–') : out ? '👋' : mine ? (possible ? possible.size : '🤫') : tipsFit(id);
            const label = kv.over ? undefined : out ? 'out' : mine ? (possible ? 'cells left' : 'your tip') : 'tips fit';
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={turn}
                mine={mine}
                out={out && !kv.over}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && !mine ? () => base.setTarget(pl.id) : undefined}
                big={big}
                bigKey={String(big)}
                label={label}
                turnText={kv.step === 'act' ? 'Hunting' : 'Placing a cube'}
                myTurnText={kv.step === 'act' ? 'Your turn!' : 'Place a cube!'}
                skin={cx('kz-seat', stuck.includes(id) && 'kz-stuck-seat')}
                chip={order.length < 4}
                icon={<JeepIcon color={colorOf(id)} size={20} />}
              >
                <span className="kz-row">
                  <MarkIcon kind="yes" color={colorOf(id)} size={13} />
                  <b>{yes}</b>
                  <MarkIcon kind="no" color={colorOf(id)} size={13} />
                  <b>{no}</b>
                  {stuck.includes(id) && !kv.over && <em className="kz-stuck-tag">🛞 Stuck</em>}
                  {kv.over && id === kv.winner && kv.treasure !== null && <em className="kz-found-tag">💰 Found it</em>}
                </span>
              </RailSeat>
            );
          })}
        </aside>
        <div className="kz-board" ref={boardRef}>
          <div className="kz-frame">
            <KhazanaMap
              map={kv}
              seats={kv.seats}
              colorOf={colorOf}
              me={seated ? meId : undefined}
              marks={kv.marks}
              jeeps={kv.jeeps}
              stuck={stuck}
              turnId={playing ? kv.turnId : null}
              reach={acting ? reachSet : undefined}
              drive={acting ? driveSet : undefined}
              spots={acting ? spotSet : undefined}
              possible={hunting ? possible : null}
              leak={leaking ? leakSet : undefined}
              sel={sel}
              planned={plan !== null ? { id: meId, at: plan } : null}
              last={last && !kv.over ? { cell: last.cell, color: colorOf(last.playerId), key: String(last.seq) } : null}
              dust={dust}
              treasure={kv.treasure}
              burst={burst}
              onTap={tap}
            />
          </div>
        </div>
        <aside className="kz-side">
          <TipCard tip={kv.myTip?.text ?? null} count={hunting && possible ? possible.size : null} watching={!seated}>
            <Legend color={color} onTips={() => setTipsOpen(true)} />
          </TipCard>
          <div className="kz-act">{body}</div>
        </aside>
      </div>
      {tipsOpen && <TipsSheet v={kv} allows={allows} me={seated ? meId : null} colorOf={colorOf} nameOf={plainName} onClose={() => setTipsOpen(false)} />}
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
        leaveWhat="Your jeep leaves the map and your tip is shown to everyone"
        kickWhat="Their jeep leaves the map and their tip is shown"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<JeepIcon color={color} size={22} />}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && <p className="kz-over-line">{kv.treasure !== null && kv.winner ? `💰 Found in ${kv.moves} moves` : `🔁 ${kv.moves} moves played`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
