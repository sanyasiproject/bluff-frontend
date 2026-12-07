// Admin user page: the forgot-password reset code (shown once) and Delete account with a typed confirm
import { useState } from 'react';
import { api } from '../lib/api';
import { cx } from '../lib/cards';
import { dateTime } from '../lib/dates';
import type { AdminDeleteBody, AdminResetCodeBody, AdminResetCodeResponse, AdminUser } from '../types';
import { Backdrop } from './Overlays';
import '../styles/land-account.css';

/** runs a change on the admin page (busy, notice, error, reload); true when it worked */
type Run = (fn: () => Promise<unknown>, done: string) => Promise<boolean>;

/** a reset code is on now */
export const resetCodeOn = (u: AdminUser, now = Date.now()) => !!u.resetCodeUntil && Date.parse(u.resetCodeUntil) > now;

/** 🔑 Reset code row: Make / New code and Turn off; a new code is shown once, never saved in the app */
export function ResetCodeRow({ token, user, busy, run }: { token: string | null; user: AdminUser; busy: boolean; run: Run }) {
  const [shown, setShown] = useState<AdminResetCodeResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const on = resetCodeOn(user);
  const send = (body: AdminResetCodeBody) => api<AdminResetCodeResponse>(`/admin/users/${user.id}/reset-code`, { body, token });

  const make = () => {
    setCopied(false);
    void run(async () => setShown(await send({ on: true })), 'Reset code made');
  };
  const off = () => {
    setShown(null);
    void run(() => send({ on: false }), 'Reset code turned off');
  };
  const copy = () => {
    if (!shown?.code) return;
    void navigator.clipboard
      ?.writeText(shown.code)
      .then(() => setCopied(true))
      .catch(() => undefined);
  };

  return (
    <>
      <div className="access-row">
        <span className="grow">
          🔑 Reset code <span className="muted small">{on ? `on until ${dateTime(user.resetCodeUntil!)}` : 'off'}</span>
        </span>
        <button className="btn small" disabled={busy} onClick={make}>
          {on ? 'New code' : 'Make code'}
        </button>
        {on && (
          <button className="btn small ghost danger-text" disabled={busy} onClick={off}>
            Turn off
          </button>
        )}
      </div>
      {shown?.code && (
        <div className="reset-code-box" role="status">
          <b className="reset-code-big" data-no-translate>
            {shown.code}
          </b>
          <p className="muted small">Send this code on WhatsApp. It's shown only once.</p>
          <div className="confirm-actions">
            <button className="btn small primary" onClick={copy}>
              {copied ? '✓ Copied' : '📋 Copy'}
            </button>
            <button className="btn small ghost" onClick={() => setShown(null)}>
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** red 🗑️ Delete account at the bottom; the button in the box works only once the username is typed */
export function DeleteAccount({ token, user, busy, run }: { token: string | null; user: AdminUser; busy: boolean; run: Run }) {
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState('');
  const matches = typed.trim().toLowerCase() === user.username;
  const close = () => {
    setAsking(false);
    setTyped('');
  };
  const erase = () => {
    const body: AdminDeleteBody = { confirm: user.username };
    close();
    void run(() => api(`/admin/users/${user.id}/delete`, { body, token }), 'Deleted account');
  };

  return (
    <section className="panel stack-tight delete-account">
      <button className="btn danger" disabled={busy} onClick={() => setAsking(true)}>
        🗑️ Delete account
      </button>
      {asking && (
        <Backdrop center onClose={close}>
          <div className="confirm-box">
            <h3>🗑️ Delete account</h3>
            <p className="muted">{`This erases ${user.displayName}'s personal data for good: name, password, friends, messages and looks. Saved games stay without the name. Type the username to confirm.`}</p>
            <input
              className="input"
              aria-label="Username"
              placeholder={user.username}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            <div className="confirm-actions">
              <button className="btn ghost" onClick={close}>
                Cancel
              </button>
              <button className={cx('btn', 'danger')} disabled={!matches} onClick={erase}>
                Delete
              </button>
            </div>
          </div>
        </Backdrop>
      )}
    </section>
  );
}
