// Profile → Settings: change my own password with the current one. Every other phone is logged out, this one gets a new login.
// While an admin's reset code is on, PasswordCard (the code form) shows in its place
import { useState } from 'react';
import { errorText } from '../lib/api';
import { PASSWORD_CHANGE_TEXT } from '../types';
import type { Auth } from '../useAuth';
import { PASSWORD_DONE_TEXT } from './PasswordCard';

export function ChangePasswordCard({ auth }: { auth: Auth }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const user = auth.user;
  if (!user || user.resetCodeOn) return null;

  const problem = next.length > 0 && next.length < 8 ? 'At least 8 characters' : next.length > 0 && next === current ? PASSWORD_CHANGE_TEXT.same : '';
  const ready = current.length > 0 && next.length >= 8 && next !== current && !busy;

  const save = async () => {
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      // every other phone is logged out and this one logs in again
      await auth.changePassword(current, next);
      setCurrent('');
      setNext('');
      setNote(PASSWORD_DONE_TEXT);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const type = show ? 'text' : 'password';
  return (
    <section className="panel stack-tight password-card pw-change">
      <h3 className="section-title">🔑 Change password</h3>
      {note ? (
        <p className="form-note">{note}</p>
      ) : (
        <form
          className="stack-tight"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <p className="muted small">Enter your current password, then pick a new one.</p>
          <input className="input" type={type} autoComplete="current-password" placeholder="Current password" aria-label="Current password" maxLength={128} value={current} onChange={(e) => (setCurrent(e.target.value), setError(''))} />
          <input className="input" type={type} autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" maxLength={128} value={next} onChange={(e) => (setNext(e.target.value), setError(''))} />
          <label className="check-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
          </label>
          {problem && <p className="form-error">{problem}</p>}
          <p className="muted small">Any other phone logged in to this account is logged out. This one stays logged in.</p>
          <button type="submit" className="btn primary block" disabled={!ready}>
            {busy ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}
      {error && <p className="form-error">{error}</p>}
    </section>
  );
}
