// An admin who opened a room from the Admin section: the slim bar that says they are hidden (or shown) and the switch for it
import '../styles/admin-watch.css';
import { useState } from 'react';
import { cx } from '../lib/cards';
import { ADMIN_WATCH_TEXT, type RoomView } from '../types';
import type { Actions } from '../useBluff';

interface Props {
  view: RoomView;
  actions: Actions;
  /** in the lobby's own layout (a row of the dock); else it floats under the table's top bar */
  inline?: boolean;
}

/** only in that admin's view (RoomView.adminWatch); nothing for an admin who joined the usual way */
export function AdminWatchBar({ view, actions, inline = false }: Props) {
  const [busy, setBusy] = useState(false);
  const watch = view.adminWatch;
  if (!watch) return null;
  const flip = () => {
    if (busy) return;
    setBusy(true);
    void actions.adminShow(!watch.shown).finally(() => setBusy(false));
  };
  return (
    <div className={cx('aw-bar', inline ? 'aw-inline' : 'aw-fixed', watch.shown && 'shown')} role="status">
      <span className="aw-text">{watch.shown ? ADMIN_WATCH_TEXT.shown : ADMIN_WATCH_TEXT.hidden}</span>
      <button type="button" className="aw-btn" disabled={busy} onClick={flip}>
        {watch.shown ? ADMIN_WATCH_TEXT.hide : ADMIN_WATCH_TEXT.show}
      </button>
    </div>
  );
}
