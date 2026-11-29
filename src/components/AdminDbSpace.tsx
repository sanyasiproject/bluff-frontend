import { cx } from '../lib/cards';
import { DB_SPACE_WARN_PCT, type AdminDbSpace as Space } from '../types';

/** bytes as MB: 2 decimals under 1 MB, 1 under 100, then whole */
function mb(bytes: number): string {
  const m = bytes / 1_048_576;
  return `${m < 1 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : Math.round(m)} MB`;
}

/** admins: database space against the free plan (red above DB_SPACE_WARN_PCT) and the biggest collections; unknown when the server can't tell */
export function AdminDbSpace({ space }: { space?: Space }) {
  const s = space?.stats ?? null;
  const top = space?.top ?? null;
  const pct = space && s ? (s.usedBytes / space.limitBytes) * 100 : 0;
  const warn = pct > DB_SPACE_WARN_PCT;
  return (
    <section className="panel as-box as-db-box">
      <h3>Database space</h3>
      <div className="as-db">
        <div className="as-db-main">
          <div className={cx('as-db-meter', warn && 'warn')} aria-hidden>
            <i style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
          <dl className="as-server">
            <dt>Used</dt>
            {space && s ? (
              <dd data-no-translate className={warn ? 'as-warn' : undefined}>
                {mb(s.usedBytes)} / {mb(space.limitBytes)} · {Math.round(pct)}%
              </dd>
            ) : (
              <dd>unknown</dd>
            )}
            {s && (
              <>
                <dt>Data</dt>
                <dd data-no-translate>{mb(s.dataBytes)}</dd>
                <dt>Indexes</dt>
                <dd data-no-translate>{mb(s.indexBytes)}</dd>
                <dt>On disk</dt>
                <dd data-no-translate>{mb(s.storageBytes)}</dd>
                <dt>Documents</dt>
                <dd data-no-translate>{s.objects.toLocaleString('en-IN')}</dd>
              </>
            )}
          </dl>
        </div>
        <div className="as-db-top">
          <p className="muted small as-line">Biggest collections</p>
          {top ? (
            <ol className="as-top">
              {top.map((c) => (
                <li key={c.name}>
                  <span data-no-translate>{c.name}</span>
                  <b data-no-translate>{mb(c.bytes)}</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted small as-line">unknown</p>
          )}
        </div>
      </div>
    </section>
  );
}
