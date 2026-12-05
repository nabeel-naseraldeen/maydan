import { useContext, useState } from 'preact/hooks';
import type { GameId } from '../../net/types';
import { FriendsContext } from '../friends';
import { t } from '../strings';
import { FriendFace } from './Friends';

/** In the waiting room: invite a friend, who sees it on their home screen. */
export function InviteFriends({ room, game }: { room: string; game: GameId }) {
  const data = useContext(FriendsContext);
  const [sent, setSent] = useState<Record<string, 'ok' | 'fail'>>({});
  if (!data || !data.friends.length) return null;
  const send = (id: string) =>
    data
      .invite(id, room, game)
      .then((ok) => setSent((s) => ({ ...s, [id]: ok ? 'ok' : 'fail' })))
      .catch(() => setSent((s) => ({ ...s, [id]: 'fail' })));
  return (
    <div class="invite-friends">
      <h2 class="setting-title">{t.inviteFriend}</h2>
      <ul class="friend-list">
        {data.friends.map((f) => (
          <li key={f.id} class="friend-row">
            <FriendFace f={f} />
            <span class="friend-name">
              <b>{f.name || t.noName}</b>
              <small class={f.online ? 'online' : 'muted'}>
                {f.online ? t.friendOnline : t.friendOffline}
              </small>
            </span>
            {sent[f.id] ? (
              <small class={sent[f.id] === 'ok' ? 'online' : 'muted'}>
                {sent[f.id] === 'ok' ? t.invited : t.inviteFailed}
              </small>
            ) : (
              <button class="btn small" onClick={() => void send(f.id)}>
                {t.invite}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** On a result screen of an online match: add the other player as a friend. */
export function AddFriendButton({ room }: { room: string | null }) {
  const data = useContext(FriendsContext);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data || !room) return null;
  if (msg) return <p class="muted add-friend-msg">{msg}</p>;
  return (
    <button
      class="btn secondary small"
      onClick={() =>
        void data
          .addFromRoom(room)
          .then((r) => setMsg(t.addResult[r]))
          .catch(() => setMsg(t.friendsOffline))
      }
    >
      {t.addOpponent}
    </button>
  );
}
