// Watcher talk: the host's "Watchers can talk" switch (lobby settings and the table menu) and the muted note watchers see
import { useContext, useState } from 'react';
import { cx } from '../lib/cards';
import { WATCH_TALK_TEXT } from '../types';
import { RoomCtx } from './RoomVote';
import { selfId } from '../lib/seatShare';

/** the host's switch; null for others, offline and older servers (no watchTalk in the view) */
function useWatchTalk(): { on: boolean; busy: boolean; flip: () => void } | null {
  const room = useContext(RoomCtx);
  const [busy, setBusy] = useState(false);
  const view = room?.view;
  if (!room || !view || selfId(view) !== view.hostId || view.watchTalk === undefined) return null;
  const on = view.watchTalk;
  const flip = () => {
    if (busy) return;
    setBusy(true);
    void room.actions.setWatchTalk(!on).finally(() => setBusy(false));
  };
  return { on, busy, flip };
}

/** lobby settings row: "🗣️ Watchers can talk" Off / On */
export function WatchTalkRow() {
  const t = useWatchTalk();
  if (!t) return null;
  return (
    <section className="panel">
      <div className="setting-row">
        <div className="grow">
          <b>🗣️ Watchers can talk</b>
          <span>People watching can chat, send emoji and use live voice. Change it any time</span>
        </div>
        <div className="mini-seg" role="group">
          {([false, true] as const).map((v) => (
            <button key={String(v)} className={cx(v === t.on && 'on')} aria-pressed={v === t.on} disabled={t.busy} onClick={() => v !== t.on && t.flip()}>
              {v ? 'On' : 'Off'}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** table menu button: flips the switch mid-game */
export function WatchTalkMenuButton() {
  const t = useWatchTalk();
  if (!t) return null;
  return (
    <button className="btn block" aria-pressed={t.on} disabled={t.busy} onClick={t.flip}>
      {t.on ? '🗣️ Watchers can talk · On' : '🤐 Watchers can talk · Off'}
    </button>
  );
}

/** in place of the chat box for a watcher the host muted */
export function WatchMutedNote() {
  return <p className="muted small watch-muted-note">{WATCH_TALK_TEXT.refused}</p>;
}
