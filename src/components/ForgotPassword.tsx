// Forgot password: username, the admin's 6-digit code and a new password; success logs in like Log in. No code yet: ask the admins
// (every admin gets a message; the answer never says whether the account exists)
import { useContext, useState, type FormEvent } from 'react';
import { errorText } from '../lib/api';
import { askPermission, autoPush } from '../lib/push';
import { askErrorText, requestPasswordForgot } from '../lib/support';
import { RESET_CODE } from '../types';
import type { Auth } from '../useAuth';
import { RoomCtx } from './RoomVote';
import '../styles/land-account.css';
import '../styles/support.css';

export const RESET_DONE_TEXT = "Password changed. You're logged in";

/** the form shown in the account sheet after "Forgot password?" */
export function ForgotPassword({ auth, initialUser, onBack, onDone }: { auth: Auth; initialUser: string; onBack: () => void; onDone: () => void }) {
  const room = useContext(RoomCtx);
  const [username, setUsername] = useState(initialUser);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = !!username.trim() && code.length === RESET_CODE.digits && password.length > 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const permission = auth.pushInvites === true ? askPermission() : null;
    setBusy(true);
    setError('');
    try {
      const res = await auth.resetPassword(username.trim().toLowerCase(), code, password);
      void autoPush(res.token, res.user.id, permission);
      room?.actions.toast(RESET_DONE_TEXT);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="stack" onSubmit={submit}>
        <h3 className="section-title">🔑 Forgot password</h3>
        <p className="muted small">Ask the admin on WhatsApp for a 6-digit code. It works for 24 hours.</p>
        <label className="label" htmlFor="reset-user">
          Username
        </label>
        <input
          id="reset-user"
          className="input"
          value={username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          onChange={(e) => setUsername(e.target.value)}
        />
        <label className="label" htmlFor="reset-code">
          6-digit code
        </label>
        <input
          id="reset-code"
          className="input"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={RESET_CODE.digits}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, RESET_CODE.digits))}
        />
        <label className="label" htmlFor="reset-pass">
          New password
        </label>
        <input
          id="reset-pass"
          className="input"
          type="password"
          value={password}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          maxLength={128}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary block" disabled={busy || !ready}>
          {busy ? 'Please wait…' : 'Set new password'}
        </button>
        <button type="button" className="link-btn" onClick={onBack}>
          ‹ Back to log in
        </button>
      </form>
      <AskAdmins initial={username} />
    </>
  );
}

/** under the code form: no code yet, so ask the admins by username */
function AskAdmins({ initial }: { initial: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  if (!open)
    return (
      <button type="button" className="link-btn ask-admins-link" onClick={() => (setName(initial), setOpen(true))}>
        No code yet? Ask the admins
      </button>
    );
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await requestPasswordForgot(name.trim().toLowerCase());
      setDone(true);
    } catch (err) {
      setError(askErrorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="stack-tight ask-admins" onSubmit={send}>
      <p className="label">No code yet? Ask the admins</p>
      {done ? (
        <p className="form-note">If that account exists, the admins have been told. Ask them for the 6-digit code.</p>
      ) : (
        <>
          <input
            className="input"
            value={name}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            placeholder="Your username"
            aria-label="Your username"
            onChange={(e) => (setName(e.target.value), setError(''))}
          />
          <button className="btn block" disabled={busy || !name.trim()}>
            {busy ? 'Sending…' : 'Send request'}
          </button>
        </>
      )}
      {error && <p className="form-error">{error}</p>}
    </form>
  );
}
