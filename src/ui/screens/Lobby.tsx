import { useState } from 'preact/hooks';
import { t } from '../strings';

export function Lobby({ code, onLeave }: { code: string; onLeave: () => void }) {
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
      <button class="btn secondary" onClick={onLeave}>
        {t.leave}
      </button>
    </div>
  );
}
