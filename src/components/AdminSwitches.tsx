// Admin ⚙️ Switches: per game on/off, hidden, NEW and option defaults; the Home banner; maintenance; coin prices. One Save with a confirm.
import { useEffect, useMemo, useState } from 'react';
import { AdminCoinPrices } from '../coins/AdminCoinPrices';
import { ADMIN_COINS, coinsReady } from '../coins/adminPrices';
import { freeChoices } from '../fun/prices';
import { api, errorText } from '../lib/api';
import { cx } from '../lib/cards';
import { timeAgo } from '../lib/dates';
import { useSettings } from '../lib/settings';
import { BANNER_MAX, BLOCKED_WORDS_MAX, GAME_CATALOG, gameInfo, gameOpt, type AdminSettingsResponse, type GameConfig, type GameKind, type GameSwitch } from '../types';
import type { Auth } from '../useAuth';
import { blockedProblem, CHAT_SWITCHES, diff, draftOf, EXPIRY_HOURS, parseBlocked, type Draft, type Expiry } from './adminSwitchDraft';
import { ConfirmBox } from './ConfirmBox';
import { Choice } from './LobbySettings';
import '../styles/land-admin-ops.css';
import '../styles/land-account.css';

type Val = string | number | boolean;

/** an audit line, cut short for the list */
const short = (line: string) => (line.length > 90 ? `${line.slice(0, 88)}…` : line);

/** one game's option defaults, with the lobby's own pickers; "Catalog" leaves an option to the game */
function DefaultsEditor({ kind, value, onChange }: { kind: GameKind; value: GameConfig['opts']; onChange: (v: GameConfig['opts']) => void }) {
  const info = gameInfo(kind);
  const opts = value ?? {};
  // nobody pays for a choice the admin made: paid ones aren't defaults
  const options = info.options.filter((o) => freeChoices(o).length > 1);
  if (options.length === 0) return <p className="muted small ao-pad">This game has no options.</p>;
  return (
    <div className="ao-defaults">
      {options.map((o) => {
        const set = Object.prototype.hasOwnProperty.call(opts, o.id);
        const v = gameOpt<Val>({ game: kind, opts }, o.id);
        return (
          <div key={o.id} className="ao-opt">
            <b>{o.label}</b>
            {o.when && <span className="muted small"> (only with {gameInfo(kind).options.find((x) => x.id === o.when!.id)?.label ?? o.when.id})</span>}
            <div className="ao-opt-row">
              <button
                type="button"
                className={cx('ao-chip', !set && 'on')}
                aria-pressed={!set}
                onClick={() => {
                  const next = { ...opts };
                  delete next[o.id];
                  onChange(next);
                }}
              >
                Catalog
              </button>
              <Choice<Val | null> value={set ? v : null} options={freeChoices(o).map((ch): [Val, string] => [ch.value, ch.label])} onPick={(nv) => nv !== null && onChange({ ...opts, [o.id]: nv })} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** one game's row: on/off, shown/hidden, NEW and its defaults */
function GameRow({ kind, sw, saved, open, onOpen, onChange }: { kind: GameKind; sw: GameSwitch; saved: GameSwitch; open: boolean; onOpen: () => void; onChange: (sw: GameSwitch) => void }) {
  const g = gameInfo(kind);
  const n = Object.keys(sw.defaults ?? {}).length;
  const changed = JSON.stringify(sw) !== JSON.stringify(saved);
  return (
    <li className={cx('ao-game', !sw.enabled && 'off', sw.hidden && 'hid', changed && 'changed')}>
      <div className="ao-game-row">
        <span className="ao-game-name">
          <span aria-hidden>{g.emoji}</span> <b>{g.name}</b>
          {changed && <i className="ao-dot" title="Not saved yet" />}
        </span>
        <Choice<boolean> value={sw.enabled} options={[[true, 'On'], [false, 'Off']]} onPick={(enabled) => onChange({ ...sw, enabled })} />
        <Choice<boolean> value={sw.hidden} options={[[false, 'Shown'], [true, 'Hidden']]} onPick={(hidden) => onChange({ ...sw, hidden })} />
        <span className="ao-new">
          <small>NEW</small>
          <Choice<boolean | null> value={sw.isNew ?? null} options={[[null, g.isNew ? 'Auto ✓' : 'Auto'], [true, 'Yes'], [false, 'No']]} onPick={(isNew) => onChange({ ...sw, isNew })} />
        </span>
        <button type="button" className={cx('ao-chip', open && 'on')} aria-expanded={open} onClick={onOpen}>
          ⚙️ Options{n > 0 && <b data-no-translate> {n}</b>}
        </button>
      </div>
      {open && <DefaultsEditor kind={kind} value={sw.defaults} onChange={(defaults) => onChange({ ...sw, defaults })} />}
    </li>
  );
}

export function AdminSwitches({ auth }: { auth: Auth }) {
  const [resp, setResp] = useState<AdminSettingsResponse | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<GameKind | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  // games by plays, for the live price list
  const popular = useSettings()?.popular;

  const take = (r: AdminSettingsResponse) => {
    setResp(r);
    setDraft(draftOf(r.settings));
  };

  useEffect(() => {
    api<AdminSettingsResponse>('/admin/settings', { token: auth.token })
      .then(take)
      .catch((err) => setError(errorText(err)));
  }, [auth.token]);

  const changes = useMemo(() => (resp && draft ? diff(resp.settings, draft) : null), [resp, draft]);
  const dirty = !!changes && changes.lines.length > 0;
  const blocked = useMemo(() => parseBlocked(draft?.blockedWords ?? ''), [draft?.blockedWords]);
  const blockedError = blockedProblem(blocked);
  const coinsOk = coinsReady(draft?.coins ?? null);

  const save = async () => {
    if (!changes || !dirty) return;
    setBusy(true);
    setError('');
    try {
      take(await api<AdminSettingsResponse>('/admin/settings', { method: 'PUT', body: changes.patch, token: auth.token }));
      setSaved(`Saved ${changes.lines.length} change${changes.lines.length === 1 ? '' : 's'}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!resp || !draft) return <section className="ao">{error ? <p className="form-error">{error}</p> : <p className="muted">Loading…</p>}</section>;
  const base = draftOf(resp.settings);
  const setGame = (kind: GameKind, sw: GameSwitch) => setDraft({ ...draft, games: { ...draft.games, [kind]: sw } });
  const b = draft.banner;
  const m = draft.maintenance;
  const last = resp.audit[0];

  return (
    <section className="ao ao-switches">
      <div className="ao-savebar panel">
        <div className="grow">
          <b>{dirty ? `${changes!.lines.length} unsaved change${changes!.lines.length === 1 ? '' : 's'}` : 'Everything is saved'}</b>
          <p className="muted small">
            {last ? (
              <>
                Last change by <b data-no-translate>{last.by ?? 'admin'}</b> · {timeAgo(last.at)}: <span data-no-translate>{last.changes.slice(0, 2).map(short).join(', ')}</span>
                {last.changes.length > 2 && ` +${last.changes.length - 2}`}
              </>
            ) : (
              'No changes yet'
            )}
          </p>
          {!coinsOk && <p className="small danger-text">{ADMIN_COINS.fix}</p>}
        </div>
        {saved && !dirty && <span className="ao-ok">✓ {saved}</span>}
        <button className="btn ghost" disabled={!dirty || busy} onClick={() => setDraft(base)}>
          Undo
        </button>
        <button className="btn primary" disabled={!dirty || busy || !!blockedError || !coinsOk} onClick={() => setAsking(true)}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}

      <div className="ao-cols">
        <div className="ao-col">
          <section className="panel ao-box">
            <h3 className="ao-h">🛠️ Maintenance</h3>
            <div className="setting-head">
              <p className="grow muted small">{m.on ? 'No new rooms or joins; rejoining still works. Home shows a card.' : 'Everything is open.'}</p>
              <Choice<boolean> value={m.on} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => setDraft({ ...draft, maintenance: { ...m, on } })} />
            </div>
            <input className="input" placeholder="Card text (optional)" maxLength={BANNER_MAX} value={m.text} onChange={(e) => setDraft({ ...draft, maintenance: { ...m, text: e.target.value } })} />
            <input className="input" placeholder="Hindi text (optional)" lang="hi" maxLength={BANNER_MAX} value={m.textHi} onChange={(e) => setDraft({ ...draft, maintenance: { ...m, textHi: e.target.value } })} />
          </section>

          <section className="panel ao-box">
            <h3 className="ao-h">📣 Home banner</h3>
            <div className="setting-head">
              <Choice<boolean> value={b.on} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => setDraft({ ...draft, banner: { ...b, on } })} />
              <Choice<'info' | 'warn'> value={b.kind} options={[['info', '📣 Info'], ['warn', '⚠️ Warning']]} onPick={(kind) => setDraft({ ...draft, banner: { ...b, kind } })} />
            </div>
            <textarea className="input ao-text" rows={2} placeholder="Banner text (English)" maxLength={BANNER_MAX} value={b.text} onChange={(e) => setDraft({ ...draft, banner: { ...b, text: e.target.value } })} />
            <textarea className="input ao-text" rows={2} placeholder="Banner text (Hindi, optional)" lang="hi" maxLength={BANNER_MAX} value={b.textHi} onChange={(e) => setDraft({ ...draft, banner: { ...b, textHi: e.target.value } })} />
            <div className="ao-expiry">
              <small className="muted">Ends</small>
              <Choice<Expiry>
                value={b.expiry}
                options={[...(b.until ? ([['keep', `Keep (${new Date(b.until).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })})`]] as [Expiry, string][]) : []), ...EXPIRY_HOURS]}
                onPick={(expiry) => setDraft({ ...draft, banner: { ...b, expiry } })}
              />
            </div>
            <p className="muted small" data-no-translate>
              {b.text.length}/{BANNER_MAX}
            </p>
          </section>

          <section className="panel ao-box">
            <h3 className="ao-h">💬 Chat</h3>
            <p className="muted small">Off: nobody can send that kind of message. Old messages can still be read and deleted.</p>
            {CHAT_SWITCHES.map(([k, name]) => (
              <div key={k} className="setting-head">
                <p className="grow">{k === 'voice' ? `🎧 ${name}` : k === 'cupVoice' ? `🏆 ${name}` : name}</p>
                <Choice<boolean> value={draft.chat[k] !== false} options={[[true, 'On'], [false, 'Off']]} onPick={(on) => setDraft({ ...draft, chat: { ...draft.chat, [k]: on } })} />
              </div>
            ))}
          </section>

          {draft.coins && <AdminCoinPrices className="ao-box" saved={resp.settings} draft={draft.coins} games={draft.games} popular={popular} onChange={(coins) => setDraft({ ...draft, coins })} />}

          <section className="panel ao-box">
            <h3 className="ao-h">🚫 Blocked words</h3>
            <p className="muted small">Names with these words are refused, and chat shows them as ***. Hindi, English and Hinglish. Players never see this list.</p>
            <textarea
              className="input ao-text ao-blocked"
              rows={5}
              aria-label="Blocked words"
              placeholder="One word per line, or comma separated"
              spellCheck={false}
              autoCapitalize="none"
              value={draft.blockedWords}
              onChange={(e) => setDraft({ ...draft, blockedWords: e.target.value })}
            />
            <p className="muted small" data-no-translate>
              {blocked.length}/{BLOCKED_WORDS_MAX}
            </p>
            {blockedError && <p className="form-error">{blockedError}</p>}
          </section>

          {resp.audit.length > 0 && (
            <section className="panel ao-box">
              <h3 className="ao-h">🕘 Recent changes</h3>
              <ul className="ao-audit">
                {resp.audit.slice(0, 8).map((a) => (
                  <li key={a.id}>
                    <b data-no-translate>{a.by ?? 'admin'}</b> <span className="muted small">{timeAgo(a.at)}</span>
                    <span className="small" data-no-translate>
                      {a.changes.map(short).join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="panel ao-box ao-col ao-games">
          <h3 className="ao-h">🎮 Games</h3>
          <p className="muted small">Off: no new rooms or games (running games finish). Hidden: off Home lists, still playable by code.</p>
          <ul className="ao-game-list">
            {GAME_CATALOG.map((g) => (
              <GameRow
                key={g.kind}
                kind={g.kind}
                sw={draft.games[g.kind]}
                saved={base.games[g.kind]}
                open={open === g.kind}
                onOpen={() => setOpen(open === g.kind ? null : g.kind)}
                onChange={(sw) => setGame(g.kind, sw)}
              />
            ))}
          </ul>
        </section>
      </div>

      {asking && changes && (
        <ConfirmBox
          title="Save these changes?"
          body={
            <span className="ao-confirm">
              Every open app updates at once.
              {changes.lines.map((l) => (
                <span key={l} className="ao-confirm-line" data-no-translate>
                  • {l}
                </span>
              ))}
            </span>
          }
          action="Save"
          danger={false}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            void save();
          }}
        />
      )}
    </section>
  );
}
