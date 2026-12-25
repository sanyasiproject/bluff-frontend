// Admin 🪙 Economy: coins in and out by reason per day, net, coins held, median and top 1%, warnings
import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../lib/api';
import { compactCoins } from '../lib/coins';
import { cx } from '../lib/cards';
import type { CoinReason, EconomyReport } from '../types';
import type { Auth } from '../useAuth';
import { AdminAlerts } from './AdminAlerts';
import { AdminGameCoins } from './AdminGameCoins';
import { AdminGifts } from './AdminGifts';
import { Columns, type Series } from './AdminOpsCharts';
import { Choice } from './LobbySettings';
import '../styles/land-admin-ops.css';

const REASONS: Record<CoinReason, { label: string; color: string }> = {
  start: { label: 'Starting coins', color: '#8b5cff' },
  login: { label: 'Daily login', color: '#3ee6ff' },
  win: { label: 'Wins', color: '#9dff5a' },
  stake: { label: 'Stakes', color: '#ff8a3d' },
  bet: { label: 'Bets', color: '#ff4fa3' },
  daily_games: { label: 'Daily games', color: '#4fc3f7' },
  missions: { label: 'Missions', color: '#ffd75e' },
  spin: { label: 'Daily spin', color: '#f06292' },
  pass: { label: 'Season pass', color: '#26a69a' },
  shop: { label: 'Shop', color: '#ef5350' },
  gift: { label: 'Gifts', color: '#ba68c8' },
  admin: { label: 'Admin', color: '#90a4ae' },
  admin_gift: { label: 'Admin gifts', color: '#f4c95d' },
  cup_prize: { label: 'Cup prizes', color: '#ff9f43' },
  cup_finish: { label: 'Cup finish prizes', color: '#ffcc80' },
  invite: { label: 'Bringing friends', color: '#5ce1a5' },
  game_fee: { label: 'Games', color: '#6f8cff' },
  chat: { label: 'Messages', color: '#e040fb' },
  cup_entry: { label: 'Cup entries', color: '#b08d57' },
  cup_pot: { label: 'Cup entries won', color: '#43a047' },
  rescue: { label: 'Rescue coins', color: '#ff7043' },
  game_give: { label: 'Coins for playing', color: '#aeea00' },
  extras: { label: 'Paid extras', color: '#00bfa5' },
};

const DAY_CHOICES: [number, string][] = [
  [7, '7 days'],
  [30, '30 days'],
  [90, '90 days'],
];

const reasonsIn = (r: Partial<Record<CoinReason, number>>) =>
  (Object.keys(r) as CoinReason[]).filter((k) => (r[k] ?? 0) > 0).sort((a, b) => (r[b] ?? 0) - (r[a] ?? 0));

const n = (v: number) => v.toLocaleString('en-IN');

export function AdminEconomy({ auth, onOpenUser }: { auth: Auth; onOpenUser?: (id: string) => void }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<EconomyReport | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await api<EconomyReport>(`/admin/economy?days=${days}`, { token: auth.token }));
      setError('');
    } catch (err) {
      setError(errorText(err));
    }
  }, [days, auth.token]);

  useEffect(() => void load(), [load]);

  const inKeys = data ? reasonsIn(data.totals.in) : [];
  const outKeys = data ? reasonsIn(data.totals.out) : [];
  const series = (keys: CoinReason[], dir: 'in' | 'out'): Series[] => keys.map((k) => ({ key: `${dir}:${k}`, label: `${dir === 'in' ? '+' : '−'} ${REASONS[k]?.label ?? k}`, color: REASONS[k]?.color ?? '#999' }));
  const totalIn = inKeys.reduce((s, k) => s + (data?.totals.in[k] ?? 0), 0);
  const totalOut = outKeys.reduce((s, k) => s + (data?.totals.out[k] ?? 0), 0);

  return (
    <section className="ao ao-economy">
      <div className="ao-toolbar">
        <Choice<number> value={days} options={DAY_CHOICES} onPick={setDays} />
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
            <Big label="Coins in" value={`+${compactCoins(totalIn)}`} tone="ok" />
            <Big label="Coins out" value={`−${compactCoins(totalOut)}`} tone="bad" />
            <Big label="Net" value={`${data.totals.net >= 0 ? '+' : '−'}${compactCoins(Math.abs(data.totals.net))}`} tone={data.totals.net > 0 ? 'warn' : undefined} />
            <Big label="Coins held" value={compactCoins(data.held.total)} sub={`${n(data.held.accounts)} accounts`} />
            <Big label="Median balance" value={compactCoins(data.held.median)} />
            <Big label="Top 1% hold" value={`${Math.round(data.held.top1Share * 100)}%`} sub={`from 🪙 ${compactCoins(data.held.top1Min)}`} />
          </div>

          {data.warnings.length > 0 && (
            <ul className="ao-warnings">
              {data.warnings.map((w) => (
                <li key={w.id} className={cx('panel', w.level)}>
                  <span aria-hidden>{w.level === 'warn' ? '⚠️' : 'ℹ️'}</span> <span data-no-translate>{w.text}</span>
                </li>
              ))}
            </ul>
          )}

          <section className="panel ao-box">
            <Columns
              label="Coins in (up) and out (down) per day"
              cols={data.daily.map((d) => ({
                key: d.day,
                tick: String(Number(d.day.slice(8))),
                values: Object.fromEntries([...inKeys.map((k) => [`in:${k}`, d.in[k] ?? 0]), ...outKeys.map((k) => [`out:${k}`, d.out[k] ?? 0])]),
              }))}
              up={series(inKeys, 'in')}
              down={series(outKeys, 'out')}
              every={days === 7 ? 1 : days === 30 ? 3 : 10}
            />
            <Columns
              label="Net per day"
              cols={data.daily.map((d) => ({ key: d.day, tick: String(Number(d.day.slice(8))), values: { up: Math.max(0, d.net), down: Math.max(0, -d.net) } }))}
              up={[{ key: 'up', label: 'More in than out', color: 'var(--nt-gold, #ffc531)' }]}
              down={[{ key: 'down', label: 'More out than in', color: 'var(--nt-cyan, #3ee6ff)' }]}
              every={days === 7 ? 1 : days === 30 ? 3 : 10}
            />
          </section>

          <div className="ao-reason-cols">
            {(['in', 'out'] as const).map((dir) => (
              <section key={dir} className="panel ao-box">
                <h3 className="ao-h">{dir === 'in' ? '⬆️ Where coins come from' : '⬇️ Where coins go'}</h3>
                <ul className="ao-reasons">
                  {(dir === 'in' ? inKeys : outKeys).map((k) => {
                    const v = data.totals[dir][k] ?? 0;
                    const all = dir === 'in' ? totalIn : totalOut;
                    return (
                      <li key={k}>
                        <i style={{ background: REASONS[k]?.color }} /> <span>{REASONS[k]?.label ?? k}</span>
                        <span className="grow" />
                        <b data-no-translate>🪙 {n(v)}</b>
                        <span className="muted small" data-no-translate>
                          {all > 0 ? Math.round((v / all) * 100) : 0}%
                        </span>
                      </li>
                    );
                  })}
                  {(dir === 'in' ? inKeys : outKeys).length === 0 && <li className="muted small">Nothing yet</li>}
                </ul>
              </section>
            ))}
          </div>

          <AdminGameCoins data={data} onOpenUser={onOpenUser} />

          <p className="ao-note muted small">
            📄 See recommendations: <code data-no-translate>bluff-backend/docs/economy.md</code> lists every source and sink with its amounts. Amounts are not changed from here.
          </p>
        </>
      )}

      {/* gift to everyone beside the coin farming alerts */}
      <div className="ag-cols">
        <AdminGifts auth={auth} />
        <AdminAlerts auth={auth} onOpenUser={onOpenUser} />
      </div>
    </section>
  );
}

function Big({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'ok' | 'bad' | 'warn' }) {
  return (
    <div className={cx('panel as-big', tone && `ao-tone-${tone}`)}>
      <span className="as-big-n" data-no-translate>
        {value}
      </span>
      <span className="as-big-l">{label}</span>
      {sub && (
        <span className="as-big-s muted small" data-no-translate>
          {sub}
        </span>
      )}
    </div>
  );
}
