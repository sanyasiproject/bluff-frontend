// Profile → Settings while no reset code is on: ask the admins for a password change (every admin gets a message from me in a
// support chat); one ask every PASSWORD_REQUEST_EVERY_H hours. Once an admin turns a code on, PasswordCard takes over
import { useState } from 'react';
import { askErrorText, nextAskAt, requestPasswordChange } from '../lib/support';
import type { Auth } from '../useAuth';
import { ConfirmBox } from './ConfirmBox';

const clock = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
/** "9:15 PM", or "Tue 9:15 PM" on another day */
const timeText = (d: Date) => (sameDay(d, new Date()) ? clock(d) : `${d.toLocaleDateString([], { weekday: 'short' })} ${clock(d)}`);
/** "at 9:15 PM" today, "tomorrow at 9:15 PM" */
const whenText = (d: Date) => (sameDay(d, new Date()) ? `at ${clock(d)}` : `tomorrow at ${clock(d)}`);

export function PasswordRequestCard({ auth }: { auth: Auth }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const user = auth.user;
  if (!user || user.resetCodeOn) return null;
  const at = user.passwordRequestAt ? new Date(user.passwordRequestAt) : null;
  const next = nextAskAt(user.passwordRequestAt);

  const send = async () => {
    setAsking(false);
    setBusy(true);
    setError('');
    try {
      await requestPasswordChange(auth.token);
      // shown at once; the next account read brings the server's time
      auth.takeUser({ ...user, passwordRequestAt: new Date().toISOString() });
      setSent(true);
    } catch (err) {
      setError(askErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel stack-tight password-card pw-ask">
      <h3 className="section-title">🔑 Password</h3>
      <p className="muted small">Forgot or want to change your password? Ask the admins.</p>
      {sent && <p className="form-note">Sent ✓ An admin will message you in 💬 Messages.</p>}
      {next && at && <p className="muted small">{`Asked at ${timeText(at)} · you can ask again ${whenText(next)}`}</p>}
      <button type="button" className="btn block" disabled={busy || !!next} onClick={() => setAsking(true)}>
        {busy ? 'Sending…' : 'Request password change'}
      </button>
      {error && <p className="form-error">{error}</p>}
      {asking && (
        <ConfirmBox
          title="Ask the admins for a password change?"
          body="Every admin gets a message from you. One of them will message you back with a 6-digit code."
          action="Send request"
          danger={false}
          onCancel={() => setAsking(false)}
          onConfirm={() => void send()}
        />
      )}
    </section>
  );
}
