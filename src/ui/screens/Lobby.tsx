import { useState } from 'preact/hooks';
import type { GameId } from '../../net/types';
import { t } from '../strings';
import { InviteFriends } from './InviteFriends';

export function Lobby({
  code,
  game,
  onLeave,
}: {
  code: string;
  game: GameId;
  onLeave: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // clipboard blocked: the code is still visible
    }
  };
  const share = () =>
    navigator.share?.({ title: t.appName, text: t.shareText(code) }).catch(() => {});
  return (
    <div class="screen center">
      <h1>{t.roomCode}</h1>
      <div class="logo latin" aria-label={t.roomCode} data-testid="room-code">
        {code}
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={copy}>
          {copied ? t.copied : t.copy}
        </button>
        {'share' in navigator && (
          <button class="btn" onClick={share}>
            {t.share}
          </button>
        )}
      </div>
      <p class="banner" role="status">
        {t.waitingOpponent}
      </p>
      <InviteFriends room={code} game={game} />
      <button class="btn secondary" onClick={onLeave}>
        {t.leave}
      </button>
    </div>
  );
}
