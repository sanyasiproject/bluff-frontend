// Dev only (?supportPreview=settings|asked|forgot|player|admin): the password request card, Forgot password's ask, and the support
// chat list as a player and as an admin, on fake data (sending needs a server; without one the error line shows)
// since the one Support chat: settings|asked show Change password and Contact admin, player the single 🛟 Support chat
// since 2026-12-26: settings shows the request card and Contact admin with 3 of 5 left, asked the same on an older server (no count)
import { useMemo, useState } from 'react';
import { LOGIN_ALERT_TEXT, SUPPORT_ID, SUPPORT_NAME, type PublicUser, type SupportChat } from '../types';
import type { Auth } from '../useAuth';
import { DmPage } from './DmPage';
import { ForgotPassword } from './ForgotPassword';
import { ContactCard } from './ContactCard';
import { PasswordRequestCard } from './PasswordRequestCard';
import { SupportList } from './SupportChats';

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const msg = (from: string, to: string, text: string, min: number) => ({ id: `${from}${min}`, from, to, text, at: ago(min), read: false });
const chat = (over: Partial<SupportChat> & Pick<SupportChat, 'id' | 'displayName'>): SupportChat => ({ username: over.displayName.toLowerCase(), avatar: null, admin: false, last: null, unread: 0, passwordRequestAt: null, open: true, ...over });

export function SupportPreview() {
  const what = new URLSearchParams(location.search).get('supportPreview') || 'settings';
  const admin = what === 'admin';
  const [user, setUser] = useState(() => ({ id: 'me', username: 'meera', displayName: 'Meera', role: admin ? 'admin' : 'user', resetCodeOn: false, passwordRequestAt: what === 'asked' ? ago(60) : null, ...(what === 'asked' ? {} : { contactLeft: 3 }) }) as unknown as PublicUser);
  const auth = useMemo(
    () => new Proxy({ user, token: null, checking: false, takeUser: setUser } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : async () => null) }) as unknown as Auth,
    [user],
  );
  const [open, setOpen] = useState<SupportChat | null>(null);
  const chats: SupportChat[] = admin
    ? [
        chat({ id: 'u1', displayName: 'Ravi', unread: 2, passwordRequestAt: ago(30), last: msg('u1', 'me', "🔑 I forgot my password and can't log in. Please help me reset it.", 30) }),
        chat({ id: 'u2', displayName: 'Priya', last: msg('me', 'u2', 'Your code is ready, check Settings', 300) }),
        chat({ id: SUPPORT_ID, displayName: SUPPORT_NAME, username: SUPPORT_ID, admin: true, open: false, last: msg(SUPPORT_ID, 'me', LOGIN_ALERT_TEXT, 600) }),
      ]
    : [chat({ id: SUPPORT_ID, displayName: SUPPORT_NAME, username: SUPPORT_ID, admin: true, unread: 1, last: msg(SUPPORT_ID, 'me', LOGIN_ALERT_TEXT, 5) })];
  return (
    <main className="screen" style={{ padding: 16, overflowY: 'auto', height: '100dvh' }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        {(what === 'settings' || what === 'asked') && <PasswordRequestCard auth={auth} />}
        {(what === 'settings' || what === 'asked') && <ContactCard auth={auth} />}
        {what === 'forgot' && <ForgotPassword auth={auth} initialUser="meera" onBack={() => undefined} onDone={() => undefined} />}
        {(what === 'player' || admin) && <SupportList auth={auth} onOpen={setOpen} fake={chats} />}
      </div>
      {open && <DmPage auth={auth} friend={open} support={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
