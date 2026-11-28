// Admin 🎮 Games: which games are loved and which need work (counts only), low-play games and one-tap hide
import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../lib/api';
import { cx } from '../lib/cards';
import { ANALYTICS_DAYS, gameInfo, type AdminSettingsResponse, type AnalyticsDays, type GameAnalytics, type GameAnalyticsRow, type GameKind } from '../types';
import type { Auth } from '../useAuth';
import { Columns, HBars } from './AdminOpsCharts';
import { Choice } from './LobbySettings';
import '../styles/land-admin-ops.css';

type SortKey = 'started' | 'finished' | 'finishRate' | 'avgMinutes' | 'rematchRate' | 'uniquePlayers' | 'botShare' | 'share';

const COLS: { key: SortKey; label: string; pct?: boolean }[] = [
  { key: 'started', label: 'Starts' },
  { key: 'finished', label: 'Finished' },
  { key: 'finishRate', label: 'Finish %', pct: true },
  { key: 'avgMinutes', label: 'Avg min' },
  { key: 'rematchRate', label: 'Rematch %', pct: true },
  { key: 'uniquePlayers', label: 'Players' },
  { key: 'botShare', label: 'Bots %', pct: true },
  { key: 'share', label: 'Share', pct: true },
];

const pct = (v: number) => `${Math.round(v * 100)}%`;
const cell = (r: GameAnalyticsRow, c: (typeof COLS)[number]) => (c.pct ? pct(r[c.key]) : c.key === 'avgMinutes' ? r.avgMinutes.toFixed(1) : r[c.key].toLocaleString('en-IN'));
const Name = ({ kind }: { kind: GameKind }) => {
  const g = gameInfo(kind);
  return (
    <span className="as-game">
      <span aria-hidden>{g.emoji}</span> <span>{g.name}</span>
    </span>
  );
};

export function AdminGames({ auth }: { auth: Auth }) {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const [data, setData] = useState<GameAnalytics | null>(null);
  const [hidden, setHidden] = useState<Partial<Record<GameKind, boolean>>>({});
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'started', desc: true });
  const [busy, setBusy] = useState<GameKind | null>(null);
  const [error, setError] = useState('');

  const takeHidden = (r: AdminSettingsResponse) =>
    setHidden(Object.fromEntries(Object.entries(r.settings.games ?? {}).map(([k, sw]) => [k, !!sw.hidden])) as Partial<Record<GameKind, boolean>>);

  const load = useCallback(async () => {
    try {
      const [a, s] = await Promise.all([
        api<GameAnalytics>(`/admin/analytics?days=${days}`, { token: auth.token }),
        api<AdminSettingsResponse>('/admin/settings', { token: auth.token }),
      ]);
      setData(a);
      takeHidden(s);
      setError('');
    } catch (err) {
      setError(errorText(err));
    }
  }, [days, auth.token]);

  useEffect(() => void load(), [load]);

  /** one tap: off Home (still playable by code), or back on */
  const toggleHidden = async (kind: GameKind) => {
    setBusy(kind);
    try {
      takeHidden(await api<AdminSettingsResponse>('/admin/settings', { method: 'PUT', body: { games: { [kind]: { hidden: !hidden[kind] } } }, token: auth.token }));
      setError('');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const hideBtn = (kind: GameKind) => (
    <button type="button" className={cx('ao-chip', hidden[kind] && 'on')} disabled={busy !== null} onClick={() => void toggleHidden(kind)}>
      {busy === kind ? '…' : hidden[kind] ? '🙈 Hidden · Show' : 'Hide'}
    </button>
  );

  const rows = data ? [...data.games].sort((a, b) => (sort.desc ? b[sort.key] - a[sort.key] : a[sort.key] - b[sort.key])) : [];
  const hours = data?.hours ?? [];
  const busiest = hours.length ? hours.indexOf(Math.max(...hours)) : -1;

  return (
    <section className="ao ao-games-tab">
      <div className="ao-toolbar">
        <Choice<AnalyticsDays> value={days} options={ANALYTICS_DAYS.map((d): [AnalyticsDays, string] => [d, `${d} days`])} onPick={setDays} />
        {data && (
          <span className="muted small">
            <span data-no-translate>
              {data.from} → {data.to}
            </span>{' '}
            · IST
          </span>
        )}
        <span className="grow" />
        <button className="btn ghost small-btn" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}
      {!data ? (
        !error && <p className="muted">Loading…</p>
      ) : (
        <>
          <div className="as-bigs ao-bigs">
            {[
              ['Games started', data.totals.started],
              ['Finished', data.totals.finished],
              ['Rooms made', data.totals.created],
              ['Players', data.totals.uniquePlayers],
            ].map(([l, v]) => (
              <div key={l} className="panel as-big">
                <span className="as-big-n" data-no-translate>
                  {(v as number).toLocaleString('en-IN')}
                </span>
                <span className="as-big-l">{l}</span>
              </div>
            ))}
          </div>

          <section className={cx('panel ao-box ao-low', data.lowPlay.length > 0 && 'has')}>
            <h3 className="ao-h">💤 Low play</h3>
            <p className="muted small">
              {`Under ${pct(data.lowPlayRule.maxShare)} of all games and under ${data.lowPlayRule.maxGames} starts in the last ${data.lowPlayRule.days} days. Hiding keeps the game playable by code or invite.`}
            </p>
            {data.lowPlay.length === 0 ? (
              <p className="small">Every game is being played. 🎉</p>
            ) : (
              <ul className="ao-low-list">
                {data.lowPlay.map((l) => (
                  <li key={l.kind}>
                    <Name kind={l.kind} />
                    <span className="muted small" data-no-translate>
                      {l.started} · {pct(l.share)}
                    </span>
                    {hideBtn(l.kind)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="ao-charts">
            <HBars label="Starts per game" rows={rows.slice().sort((a, b) => b.started - a.started).map((r) => ({ key: r.kind, label: <Name kind={r.kind} />, value: r.started, dim: hidden[r.kind] }))} />
            <div className="ao-chart-stack">
              <Columns
                label="Games per day"
                cols={data.daily.map((d) => ({ key: d.day, tick: String(Number(d.day.slice(8))), values: { finished: d.finished, open: Math.max(0, d.started - d.finished) } }))}
                up={[
                  { key: 'finished', label: 'Finished', color: 'var(--nt-lime, #9dff5a)' },
                  { key: 'open', label: 'Not finished', color: 'var(--nt-violet, #8b5cff)' },
                ]}
                every={days === 7 ? 1 : days === 30 ? 3 : 10}
              />
              <Columns
                label={busiest >= 0 && hours[busiest] > 0 ? `Busiest hours (IST) · peak ${busiest}:00` : 'Busiest hours (IST)'}
                cols={hours.map((n, h) => ({ key: String(h), tick: String(h), values: { n } }))}
                up={[{ key: 'n', label: 'Starts', color: 'var(--nt-cyan, #3ee6ff)' }]}
                every={3}
                legend={false}
              />
            </div>
          </div>

          <div className="panel ao-table-wrap">
            <table className="ao-table">
              <thead>
                <tr>
                  <th scope="col">Game</th>
                  {COLS.map((c) => (
                    <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                      <button type="button" onClick={() => setSort({ key: c.key, desc: sort.key === c.key ? !sort.desc : true })}>
                        {c.label}
                        {sort.key === c.key && (sort.desc ? ' ▾' : ' ▴')}
                      </button>
                    </th>
                  ))}
                  <th scope="col">Home</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.kind} className={cx(hidden[r.kind] && 'hid')}>
                    <th scope="row">
                      <Name kind={r.kind} />
                    </th>
                    {COLS.map((c) => (
                      <td key={c.key} data-no-translate>
                        {cell(r, c)}
                      </td>
                    ))}
                    <td>{hideBtn(r.kind)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
