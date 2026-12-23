import { useState } from 'react';
import { createPortal } from 'react-dom';
import { talkCost } from '../coins/prices';
import { TalkCoins, TalkHead } from '../coins/PriceTag';
import { COIN_UI } from '../coins/text';
import { useMyCoins } from '../coins/wallet';
import { FunTab, TrayTabs, useFunOn, useFunSeen, type TrayTab } from '../fun/FunTab';
import { useBack } from '../lib/back';
import { cx } from '../lib/cards';
import { chatOn, useSettings } from '../lib/settings';
import { chatSetOf, type ChatKind, type RoomView } from '../types';
import { RoomChatInput, RoomChatList, useRoomChat } from './RoomChat';
import { useOfflinePlay } from '../offline/context';
import { watcherMuted } from '../lib/watchTalk';
import { WatchMutedNote } from './WatchTalk';
import { selfId } from '../lib/seatShare';

/** 💬 opens a small tray: the room's chat list and a typing box (with a view), one row of emoji, then short message pills; tap outside to close */
export function QuickChat({ onSend, view }: { onSend: (kind: ChatKind, index: number) => void; view?: RoomView }) {
  const [open, setOpen] = useState(false);
  useBack(open ? () => setOpen(false) : undefined);
  // Chat | Fun: the Fun side only while something on it is for me
  const [tab, setTab] = useState<TrayTab>('chat');
  const funOn = useFunOn(view);
  const funSeen = useFunSeen();
  const side = funOn ? tab : 'chat';
  const { list, unread } = useRoomChat(view, open && side === 'chat');
  // the table's own emoji and lines: each game has its own set
  const set = chatSetOf(view?.config.game);
  // an admin switched quick chat off: no emoji or quick lines
  const settings = useSettings();
  const quick = chatOn(settings, 'quick');
  // what each kind of message costs me now; while all are free nothing about coins shows
  const coins = useMyCoins();
  const emojiCost = talkCost(settings, 'emoji', coins);
  const readyCost = talkCost(settings, 'ready', coins);
  const typedCost = talkCost(settings, 'typed', coins);
  const noEmoji = emojiCost.short || emojiCost.login;
  const noReady = readyCost.short || readyCost.login;
  // offline on one phone: nobody to chat with
  const offline = useOfflinePlay();
  // a watcher the host muted reads the chat but can't send
  const muted = watcherMuted(view);
  if (offline) return null;
  /** the prices of what this tray offers me */
  const costs = muted ? [] : [...(quick ? [emojiCost, readyCost] : []), ...(view && chatOn(settings, 'room') ? [typedCost] : [])];

  const openTray = () => {
    setTab('chat');
    setOpen(true);
  };
  const send = (kind: ChatKind, index: number) => {
    onSend(kind, index);
    setOpen(false);
  };

  return (
    <>
      <button className="icon-btn chat-btn" aria-label={unread > 0 ? `Chat, ${unread} new` : 'Chat'} aria-expanded={open} onClick={openTray}>
        💬
        {unread > 0 && <span className="req-dot">{unread > 99 ? '99+' : unread}</span>}
        {funOn && !funSeen && <span className="fun-dot" aria-hidden />}
      </button>
      {/* drawn at the page's top level: inside a top bar with its own layer (the lobby's) seats and buttons would cover it */}
      {open &&
        createPortal(
          <div className="tray-backdrop" onClick={() => setOpen(false)}>
            <div className={cx('chat-tray', view && 'with-list', costs.some((c) => c.price > 0) && 'priced', side === 'fun' && 'fun-side')} role="dialog" aria-label="Chat" onClick={(e) => e.stopPropagation()}>
              <div className="tray-handle" />
              {funOn && <TrayTabs tab={tab} onTab={setTab} />}
              {side === 'fun' && view ? (
                <FunTab view={view} onDone={() => setOpen(false)} />
              ) : (
                <>
                  <TalkCoins coins={coins} costs={costs} />
                  {view && <RoomChatList list={list} meId={selfId(view)} />}
                  {view && !muted && <RoomChatInput cost={typedCost} onSent={() => setOpen(false)} />}
                  {muted && <WatchMutedNote />}
                  {!quick && !muted && <p className="muted small quick-chat-off">Quick chat is turned off for now</p>}
                  {quick && !muted && <TalkHead cost={emojiCost} line={COIN_UI.emoji} />}
                  {quick && !muted && (
                    <div className={cx('reaction-row', noEmoji && 'cn-off')}>
                      {set.reactions.map((emoji, i) => (
                        <button key={emoji} className="reaction-btn" aria-label={`React ${emoji}`} disabled={noEmoji} onClick={() => send('reaction', i)}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                  {quick && !muted && <TalkHead cost={readyCost} line={COIN_UI.ready} />}
                  {quick && !muted && (
                    <div className={cx('message-pills', noReady && 'cn-off')} data-no-translate>
                      {set.messages.map((text, i) => (
                        <button key={text} className="message-pill" disabled={noReady} onClick={() => send('message', i)}>
                          {text}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
