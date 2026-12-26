// Profile → Settings while no reset code is on: ask the admins for a password change (every admin gets a message from me in a
// support chat); one ask every PASSWORD_REQUEST_EVERY_H hours. Once an admin turns a code on, PasswordCard takes over
// since 2026-12-26: back in Settings as its own card; it sends POST /api/me/contact { kind: 'password' } and counts as one of the day's messages
import { useState } from 'react';
import { ApiError, errorText } from '../lib/api';
import { afterContact, askErrorText, contactLeftOf, nextAskAt, sendContact } from '../lib/support';
import { CONTACT_LIMIT_TEXT, CONTACT_PER_DAY } from '../types';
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
  // admins make the codes themselves
  // since 2026-12-26 admins get this too: their message goes to the other admins and shows in Queries
  if (!user || user.resetCodeOn) return null;
  const at = user.passwordRequestAt ? new Date(user.passwordRequestAt) : null;
  // messages left today; an older server doesn't say, so its wait between asks stays
  const left = contactLeftOf(user);
  const next = left === undefined ? nextAskAt(user.passwordRequestAt) : null;
  const none = left !== undefined && left <= 0;

  const send = async () => {
    setAsking(false);
    setBusy(true);
    setError('');
    try {
      const res = await sendContact(auth.token, { kind: 'password' });
      // shown at once; the next account read brings the server's time
      auth.takeUser(afterContact(user, res));
      setSent(true);
    } catch (err) {
      // the day's limit is said as the server says it
      setError(left === undefined ? askErrorText(err) : errorText(err));
      if (err instanceof ApiError && err.status === 429) void auth.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel stack-tight password-card pw-ask">
      <h3 className="section-title">🔑 Request password change</h3>
      <p className="muted small">Forgot it or want a new one? Ask the admins. They send you a reset code.</p>
      {sent && <p className="form-note">Sent ✓ The admins will answer in 💬 Messages</p>}
      {next && at && <p className="muted small">{`Asked at ${timeText(at)} · you can ask again ${whenText(next)}`}</p>}
      {none ? (
        <p className="muted small pw-ask-limit">{CONTACT_LIMIT_TEXT}</p>
      ) : (
        <button type="button" className="btn block" disabled={busy || sent || !!next} onClick={() => setAsking(true)}>
          {busy ? 'Sending…' : 'Request password change'}
        </button>
      )}
      {error && <p className="form-error">{error}</p>}
      {asking && (
        <ConfirmBox
          title="Ask the admins for a password change?"
          body={left === undefined ? 'The admins get your request. They answer in 💬 Messages with a reset code.' : `The admins get your request and answer in 💬 Messages. It counts as 1 of your ${CONTACT_PER_DAY} messages today.`}
          action="Send request"
          danger={false}
          onCancel={() => setAsking(false)}
          onConfirm={() => void send()}
        />
      )}
    </section>
  );
}
