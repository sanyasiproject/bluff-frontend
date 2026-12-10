import { useEffect } from 'react';
import { CupPeekButton } from '../cups/CupPeek';
import { CupVoiceButtons } from '../cups/voice/CupVoiceButtons';
import { useCupVoice } from '../cups/voice/engine';
import { cx } from '../lib/cards';
import { setHear, setMic, syncLiveVoice, useLiveVoice } from '../lib/liveVoice';
import { chatOn, useSettings } from '../lib/settings';
import { voiceSelf } from '../lib/watchTalk';
import type { PublicPlayer, RoomView } from '../types';

/** room voice is on for the whole app (an admin switch; older servers: on); cup match rooms use the cup's voice instead */
export function useVoiceOn(view?: RoomView | null): boolean {
  return chatOn(useSettings(), 'voice') && !view?.cupMatch;
}

/** keeps live voice in step with the room; mounted once in App */
export function LiveVoiceSync({ view }: { view: RoomView | null }) {
  // an admin turned live voice off for the whole app: every peer goes
  const on = useVoiceOn(view);
  useEffect(() => syncLiveVoice(on ? view : null), [view, on]);
  return null;
}

/** 🔊 hear and 🎙️ talk, each saying ON or OFF; for logged-in players with a seat (and watchers while the host lets them talk), while the host has voice on. wide: the lobby row, with words */
export function LiveVoiceButtons({ view, onToast, wide = false }: { view: RoomView; onToast: (text: string) => void; wide?: boolean }) {
  // a cup match room: 🏆 the whole cup over the game, and everyone in the cup talks together
  if (view.cupMatch)
    return (
      <span className="live-voice cup-table-tools">
        <CupPeekButton link={view.cupMatch} />
        <CupVoiceButtons cupId={view.cupMatch.cupId} wide={wide} />
      </span>
    );
  return <RoomVoiceButtons view={view} onToast={onToast} wide={wide} />;
}

function RoomVoiceButtons({ view, onToast, wide }: { view: RoomView; onToast: (text: string) => void; wide: boolean }) {
  const v = useLiveVoice();
  const me = voiceSelf(view);
  const appOn = useVoiceOn(view);
  if (!appOn || !me || !me.registered || !view.config.voice) return null;
  const say = (err: string | null) => err && onToast(`🎙️ ${err}`);
  return (
    <div className={cx('live-voice', wide && 'wide')} role="group" aria-label="Live voice">
      <button
        type="button"
        className={cx('live-btn', v.hear ? 'on' : 'off')}
        aria-pressed={v.hear}
        aria-label={v.hear ? 'Hearing others: on. Tap to turn off' : 'Hearing others: off. Tap to turn on'}
        disabled={v.busy}
        onClick={() => void setHear(!v.hear).then(say)}
      >
        <span className="live-icon">{v.hear ? '🔊' : '🔇'}</span>
        <small>{wide ? `Hear · ${v.hear ? 'On' : 'Off'}` : v.hear ? 'ON' : 'OFF'}</small>
      </button>
      <button
        type="button"
        className={cx('live-btn', v.mic ? 'on talking' : 'off')}
        aria-pressed={v.mic}
        aria-label={v.mic ? 'Your mic: on. Tap to turn off' : 'Your mic: off. Tap to turn on'}
        disabled={v.busy}
        onClick={() => void setMic(!v.mic).then(say)}
      >
        <span className="live-icon">
          🎙️
          {!v.mic && <i className="live-slash" aria-hidden />}
        </span>
        <small>{wide ? `Mic · ${v.mic ? 'On' : 'Off'}` : v.mic ? 'ON' : 'OFF'}</small>
      </button>
    </div>
  );
}

/** the one quiet line under the game's top bar when this network can't connect; never a popup */
export function LiveVoiceNotice() {
  const v = useLiveVoice();
  const cup = useCupVoice();
  const notice = v.notice ?? cup.notice;
  if (!notice) return null;
  return (
    <p className="live-notice" role="status">
      🔇 {notice}
    </p>
  );
}

/** a player's (or watcher's) mic on their box: 🎙️ green when talking, crossed out when their mic is off, ⚠️ when this phone can't hear them yet */
export function LiveMark({ player }: { player: Pick<PublicPlayer, 'id' | 'name' | 'live' | 'mic'> & { username?: string | null } }) {
  const v = useLiveVoice();
  const cup = useCupVoice();
  // a cup match: the cup's voice says who is in and talking
  const inCup = cup.cupId && player.username ? (cup.state?.people.find((x) => x.username === player.username) ?? null) : null;
  if (!player.live && !inCup) return null;
  const stuck = inCup ? cup.stuck.includes(inCup.id) : v.stuck.includes(player.id);
  // older servers don't say: treat them as talking
  const talking = inCup ? inCup.mic : player.mic !== false;
  const label = stuck ? `Can't hear ${player.name} right now` : talking ? `${player.name}'s mic is on` : `${player.name}'s mic is off`;
  return (
    <span className={cx('seat-live', stuck ? 'stuck' : talking ? 'mic-on' : 'mic-off')} aria-label={label} title={label}>
      {stuck ? '⚠️' : '🎙️'}
      {!stuck && !talking && <i className="live-slash" aria-hidden />}
    </span>
  );
}
