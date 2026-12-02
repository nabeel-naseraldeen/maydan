import { t } from '../strings';
import { useAppUpdate } from '../useAppUpdate';

export interface HomeProps {
  name: string;
  onName: (name: string) => void;
  online: boolean;
  onlineConfigured: boolean;
  canPlay: boolean;
  onCreate: () => void;
  onJoin: () => void;
  onLocal: () => void;
  onSettings: () => void;
  onBadges: () => void;
  notice?: string;
  busy: boolean;
  rejoin: string | null;
  onRejoin: () => void;
  onForget: () => void;
}

export function Home(p: HomeProps) {
  const update = useAppUpdate();
  return (
    <div class="screen center">
      <div class="brand">
        <img
          class="brand-mark"
          src={`${import.meta.env.BASE_URL}icon.svg`}
          alt=""
          width={88}
          height={88}
        />
        <h1 class="logo display">{t.appName}</h1>
      </div>
      <p class="muted">{t.tagline}</p>
      <div class="stack">
        {update?.status === 'available' && (
          <div class="banner update stack" style={{ maxWidth: 'none' }}>
            <a class="btn" href={update.update.apkUrl}>
              {t.updateTo(update.update.version)}
            </a>
            <small>{t.updateHint}</small>
          </div>
        )}
        {!p.online && <div class="banner warn">{t.offlineBanner}</div>}
        {p.notice && (
          <div class="banner error" role="alert">
            {p.notice}
          </div>
        )}
        {!p.canPlay && <div class="banner warn">{t.noCategories}</div>}
        {p.rejoin && (
          <div class="banner stack" style={{ maxWidth: 'none' }}>
            <span>
              {t.rejoinPrompt('')}
              <b class="latin">{p.rejoin}</b>
            </span>
            <div class="row" style={{ justifyContent: 'center' }}>
              <button class="btn" disabled={p.busy} onClick={p.onRejoin}>
                {t.rejoin}
              </button>
              <button class="btn secondary" onClick={p.onForget}>
                {t.leave}
              </button>
            </div>
          </div>
        )}
        <label class="stack" style={{ gap: '6px', textAlign: 'start' }}>
          {t.yourName}
          <input
            class="field"
            value={p.name}
            maxLength={20}
            placeholder={t.namePlaceholder}
            onInput={(e) => p.onName((e.target as HTMLInputElement).value)}
          />
        </label>
        <button class="btn" disabled={!p.canPlay || p.busy} onClick={p.onCreate}>
          {p.busy ? t.connecting : t.createRoom}
        </button>
        <button class="btn" disabled={!p.canPlay} onClick={p.onJoin}>
          {t.joinRoom}
        </button>
        <button class="btn secondary" disabled={!p.canPlay} onClick={p.onLocal}>
          {t.localPlay}
        </button>
        <button class="btn secondary" onClick={p.onBadges}>
          🏅 {t.badges}
        </button>
        <button class="btn secondary" onClick={p.onSettings}>
          {t.settings}
        </button>
        {!p.onlineConfigured && <small class="muted">{t.onlineUnavailable}</small>}
      </div>
    </div>
  );
}
