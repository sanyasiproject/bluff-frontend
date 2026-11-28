// Home's admin messages: the banner in the top bar (closable for this visit) and the maintenance card
import { useState } from 'react';
import '../styles/land-ops.css';
import { useLang } from '../lib/i18n/lang';
import type { AppBanner, AppMaintenance } from '../types';

const DISMISS_KEY = 'bluff.bannerClosed';

const closedText = (): string | null => {
  try {
    return sessionStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
};

/** the admin's message on top of Home, in Hindi when the app is in Hindi and there is a Hindi text */
export function OpsBanner({ banner }: { banner: AppBanner }) {
  const lang = useLang();
  const key = `${banner.kind}:${banner.text}`;
  const [closed, setClosed] = useState(closedText);
  if (closed === key) return null;
  const hi = lang === 'hi' && !!banner.textHi?.trim();
  const close = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, key);
    } catch {
      // private mode: closed until the page reloads
    }
    setClosed(key);
  };
  return (
    <div className={`home-notice ops-banner ${banner.kind}`} role={banner.kind === 'warn' ? 'alert' : 'status'}>
      <span className="home-notice-icon" aria-hidden>
        {banner.kind === 'warn' ? '⚠️' : '📣'}
      </span>
      <p className="home-notice-text" data-no-translate lang={hi ? 'hi' : 'en'}>
        {hi ? banner.textHi : banner.text}
      </p>
      <button type="button" className="icon-btn ops-banner-x" aria-label="Close" onClick={close}>
        ✕
      </button>
    </div>
  );
}

/** maintenance: no new rooms for now; a saved seat can still be taken back */
export function MaintenanceCard({ maintenance, canRejoin }: { maintenance: AppMaintenance; canRejoin: boolean }) {
  const lang = useLang();
  const own = (lang === 'hi' && maintenance.textHi?.trim()) || maintenance.text?.trim() || null;
  return (
    <section className="ops-maint" role="status">
      <span className="ops-maint-icon" aria-hidden>
        🛠️
      </span>
      <div className="ops-maint-body">
        <b>Under maintenance</b>
        {own ? (
          <p data-no-translate>{own}</p>
        ) : (
          <p>We're fixing a few things. New rooms are paused for a little while.</p>
        )}
        {canRejoin && <p className="ops-maint-sub">Your game is safe: tap Rejoin to go back.</p>}
      </div>
    </section>
  );
}
