import { useContext, useState } from 'preact/hooks';
import type { AddFriendResult, Friend } from '../../net/types';
import { FriendsContext } from '../friends';
import { t } from '../strings';
import { useDigits } from '../view';

/** A friend's first letter in a coloured circle, with the online dot. */
export function FriendFace({ f }: { f: Friend }) {
  const letter = (f.name.trim() || t.noName).charAt(0);
  return (
    <span class={`friend-face ${f.online ? 'online' : ''}`} aria-hidden="true">
      {letter}
    </span>
  );
}

export function FriendsScreen({
  lastRoom,
  online,
  onBack,
}: {
  /** The room this device last played in, to add that opponent. */
  lastRoom: string | null;
  online: boolean;
  onBack: () => void;
}) {
  const data = useContext(FriendsContext);
  const { num } = useDigits();
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const report = (r: AddFriendResult) => setMsg(t.addResult[r]);
  const run = async (p: Promise<AddFriendResult>) => {
    setBusy(true);
    try {
      report(await p);
    } catch {
      setMsg(t.friendsOffline);
    } finally {
      setBusy(false);
    }
  };
  const submit = (e: Event) => {
    e.preventDefault();
    const code = value.replace(/[\s#-]/g, '').toUpperCase();
    if (!data || code.length !== 6) return setMsg(t.addResult.not_found);
    void run(data.add(code)).then(() => setValue(''));
  };
  const copy = async () => {
    if (!data?.code) return;
    try {
      await navigator.clipboard.writeText(data.code);
      setCopied(true);
    } catch {
      // the code is still on screen
    }
  };
  const share = () =>
    data?.code &&
    navigator.share?.({ title: t.appName, text: t.shareFriendText(data.code) }).catch(() => {});

  return (
    <div class="screen center friends-screen">
      <h1>{t.friendsTitle}</h1>
      {!data || !online ? (
        <p class="banner warn">{t.friendsOffline}</p>
      ) : (
        <>
          <div class="friend-code-card">
            <span class="muted">{t.myFriendCode}</span>
            <b class="logo latin" data-testid="friend-code">
              {data.code ?? '······'}
            </b>
            <small class="muted">{t.myFriendCodeHint}</small>
            <div class="row" style={{ justifyContent: 'center' }}>
              <button class="btn secondary small" disabled={!data.code} onClick={copy}>
                {copied ? t.copied : t.copy}
              </button>
              {'share' in navigator && (
                <button class="btn secondary small" disabled={!data.code} onClick={share}>
                  {t.share}
                </button>
              )}
            </div>
          </div>

          <form class="friend-add" onSubmit={submit}>
            <label for="friend-code">{t.addFriendLabel}</label>
            <div class="row">
              <input
                id="friend-code"
                class="field code-input latin"
                value={value}
                maxLength={8}
                placeholder={t.addFriendPlaceholder}
                autoComplete="off"
                autoCapitalize="characters"
                spellcheck={false}
                onInput={(e) => setValue((e.target as HTMLInputElement).value)}
              />
              <button class="btn" disabled={busy}>
                {t.addFriend}
              </button>
            </div>
            {lastRoom && (
              <button
                type="button"
                class="btn secondary small"
                disabled={busy}
                onClick={() => void run(data.addFromRoom(lastRoom))}
              >
                {t.addLastOpponent(lastRoom)}
              </button>
            )}
            {msg && (
              <p class="muted" role="status">
                {msg}
              </p>
            )}
          </form>

          {data.friends.length === 0 ? (
            <p class="muted">{t.noFriends}</p>
          ) : (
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
                  {f.wins + f.losses + f.draws > 0 && (
                    <span
                      class="friend-record latin"
                      aria-label={t.vsRecordLabel(num(f.wins), num(f.losses), num(f.draws))}
                    >
                      {t.vsRecordShort(num(f.wins), num(f.losses))}
                    </span>
                  )}
                  <button
                    class={`btn secondary small friend-remove ${removing === f.id ? 'confirm' : ''}`}
                    aria-label={t.removeFriendConfirm(f.name || t.noName)}
                    onClick={() => {
                      if (removing !== f.id) return setRemoving(f.id);
                      setRemoving(null);
                      void data.remove(f.id).catch(() => setMsg(t.friendsOffline));
                    }}
                  >
                    {removing === f.id ? `${t.removeFriend}؟` : '✕'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <button class="btn secondary" onClick={onBack}>
        {t.back}
      </button>
    </div>
  );
}
