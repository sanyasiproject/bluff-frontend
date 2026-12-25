import { useEffect, useState } from 'react';
import { BaithakLogo, BaithakWordmark } from '../art/BaithakLogo';
import { APP_FULL_NAME } from '../art/appVariant';
import type { ConnStatus } from '../useBluff';

/** what the intro says while it waits, by seconds waited */
function statusLine(sec: number, status: ConnStatus): string {
  if (sec < 3) return 'Setting up the baithak…';
  if (sec < 15) return 'Waking up the server…';
  if (sec < 45) return 'The free server sleeps after a break. This can take up to a minute.';
  return status === 'offline' ? 'Still trying… check your internet connection.' : 'Almost there…';
}

/** how long its own line stays before the usual ones */
const LINE_SEC = 8;

/** intro shown while the app starts and the server wakes up; index.html has the same markup for the first paint */
export function Splash({ status, line }: { status: ConnStatus; /** said first, instead of the usual line */ line?: string }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setSec(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <main className="splash nt-night">
      <BaithakLogo size={120} className="nt-splash-logo" />
      <h1 className="splash-h1">
        <BaithakWordmark size={64} className="nt-splash-word" title={APP_FULL_NAME} showVariant />
      </h1>
      <p className="splash-tag">Ludo, Saanp Seedhi, cards, darts and more — with your friends</p>
      <div className="splash-loader" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <p className="splash-status" aria-live="polite">
        {line && sec < LINE_SEC ? line : statusLine(sec, status)}
      </p>
      {sec >= 60 && (
        <button className="nt-btn ghost" onClick={() => location.reload()}>
          Try again
        </button>
      )}
    </main>
  );
}
