// One message a day to the admins (password help, a report, anything else): the card in Profile → Settings and the button under
// the 🛟 Support chat. A player never sees who the admins are; the answer comes in the Support chat
// since 2026-12-26: CONTACT_PER_DAY messages a day ("N of 5 messages left today"); password help moved to PasswordRequestCard
import { useEffect, useState } from 'react';
import { ApiError, errorText } from '../lib/api';
import { cx } from '../lib/cards';
import { afterContact, contactLeftOf, contactLeftText, sendContact, useNextContact, writeAgainText } from '../lib/support';
import { CONTACT_LIMIT_TEXT, CONTACT_MIN_LENGTH, CONTACT_TEXT, DM_MAX_LENGTH, type ContactKind, type DirectMessage } from '../types';
import type { Auth } from '../useAuth';
import { ConfirmBox } from './ConfirmBox';
import { Backdrop } from './Overlays';
import '../styles/support.css';

/** what the message is about, and the words in the empty box */
const KINDS: { kind: ContactKind; label: string; hint: string }[] = [
  { kind: 'report', label: '🚩 Report a player', hint: "The player's name and what happened" },
  { kind: 'other', label: '💬 Something else', hint: 'Write your message' },
];

/** the form, or when the next message may go; `onSent` gets the message as the Support chat shows it */
export function ContactCard({ auth, onSent }: { auth: Auth; onSent?: (message: DirectMessage | null) => void }) {
  const user = auth.user;
  const [kind, setKind] = useState<ContactKind | null>(null);
  const [text, setText] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const next = useNextContact(user?.passwordRequestAt);
  // admins are the ones who answer
  // since 2026-12-26 admins get this too: their message goes to the other admins and shows in Queries
  if (!user) return null;
  // messages left today; an older server doesn't say, so its once-a-day wait stays
  const left = contactLeftOf(user);
  const locked = left === undefined ? !!next : left <= 0;

  const count = [...text.trim()].length;
  const picked = KINDS.find((k) => k.kind === kind);
  // a password ask may go without a note
  const short = count < CONTACT_MIN_LENGTH && !(kind === 'password' && count === 0);
  const over = count > DM_MAX_LENGTH;
  const ready = !!kind && !short && !over && !busy;
  const hint = !kind ? (count > 0 ? CONTACT_TEXT.kind : '') : short && count > 0 ? CONTACT_TEXT.short : '';

  const send = async () => {
    setAsking(false);
    if (!kind) return;
    setBusy(true);
    setError('');
    try {
      const body = text.trim();
      const res = await sendContact(auth.token, body ? { kind, text: body } : { kind });
      // shown at once; the next account read brings the server's time
      auth.takeUser(afterContact(user, res));
      setText('');
      setKind(null);
      setSent(true);
      onSent?.(res.message);
    } catch (err) {
      setError(errorText(err));
      // written already today (from another phone): the account read brings the time
      if (err instanceof ApiError && err.status === 429) void auth.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel stack-tight contact-card">
      <h3 className="section-title">✉️ Contact admin</h3>
      {sent && (next || left !== undefined) && <p className="form-note">Sent ✓ The admins will answer in 💬 Messages</p>}
      {locked ? (
        <p className="muted small contact-limit">{left === undefined && next ? writeAgainText(next) : CONTACT_LIMIT_TEXT}</p>
      ) : (
        <>
          {left === undefined ? (
            <p className="muted small">Your message goes to the admins. You can write once a day.</p>
          ) : (
            <p className="muted small">
              <span>Your message goes to the admins.</span> <b className="contact-left">{contactLeftText(left)}</b>
            </p>
          )}
          <div className="contact-kinds" role="group" aria-label="What is it about?">
            {KINDS.map((k) => (
              <button key={k.kind} type="button" className={cx('contact-kind', kind === k.kind && 'on')} aria-pressed={kind === k.kind} onClick={() => (setKind(k.kind), setError(''), setSent(false))}>
                {k.label}
              </button>
            ))}
          </div>
          <textarea
            className="input contact-text"
            rows={2}
            maxLength={DM_MAX_LENGTH + 20}
            placeholder={picked?.hint ?? 'Write your message'}
            aria-label="Your message"
            value={text}
            onChange={(e) => (setText(e.target.value), setError(''))}
          />
          <div className="contact-foot">
            <span className={cx('muted small contact-count', over && 'over')}>{`${count}/${DM_MAX_LENGTH}`}</span>
            <button type="button" className="btn primary" disabled={!ready} onClick={() => setAsking(true)}>
              {busy ? 'Sending…' : 'Send'}
            </button>
          </div>
          {hint && <p className="muted small">{hint}</p>}
          {error && <p className="form-error">{error}</p>}
        </>
      )}
      {asking && (
        <ConfirmBox
          title="Send this message to the admins?"
          body={left === undefined ? 'You can write once a day. They will answer in 💬 Messages.' : 'They will answer in 💬 Messages.'}
          action="Send"
          danger={false}
          onCancel={() => setAsking(false)}
          onConfirm={() => void send()}
        />
      )}
    </section>
  );
}

/** under the 🛟 Support chat in place of a reply box: one button to the form (`onOpen`), or when the next message may go */
export function ContactBar({ auth, onOpen }: { auth: Auth; onOpen: () => void }) {
  const next = useNextContact(auth.user?.passwordRequestAt);
  const refresh = auth.refresh;
  // written from another phone today: the account read brings the time
  useEffect(() => void refresh(), [refresh]);
  if (next) return <p className="muted small dm-off">{writeAgainText(next)}</p>;
  return (
    <button type="button" className="btn primary block" onClick={onOpen}>
      ✉️ Contact admin
    </button>
  );
}

/** the form as a popup over the Support chat; it closes once the message went */
export function ContactPop({ auth, onClose, onSent }: { auth: Auth; onClose: () => void; onSent: (message: DirectMessage | null) => void }) {
  return (
    <Backdrop center onClose={onClose} panel="contact-pop">
      <ContactCard
        auth={auth}
        onSent={(m) => {
          onSent(m);
          onClose();
        }}
      />
    </Backdrop>
  );
}
