import { t } from '../strings';
import { useAppUpdate } from '../useAppUpdate';
import type { GameKind } from '../settings';

export interface HomeProps {
  name: string;
  onName: (name: string) => void;
  online: boolean;
  onlineConfigured: boolean;
  canPlay: boolean;
  onCreate: () => void;
  onJoin: () => void;
  onLocal: () => void;
  onBot: () => void;
  onSettings: () => void;
  onBadges: () => void;
  notice?: string;
  busy: boolean;
  rejoin: string | null;
  onRejoin: () => void;
  onForget: () => void;
  game: GameKind;
  onGame: (g: GameKind) => void;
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
        <div class="stack" style={{ gap: '6px' }}>
          <span>{t.chooseGame}</span>
          <div class="toggle" role="group" aria-label={t.chooseGame}>
            <button class="btn" aria-pressed={p.game === 'quiz'} onClick={() => p.onGame('quiz')}>
              {t.quizGame}
            </button>
            <button class="btn" aria-pressed={p.game === 'hand'} onClick={() => p.onGame('hand')}>
              🃏 {t.handGame}
            </button>
          </div>
          {p.game === 'hand' && <small class="muted">{t.handOnlineOnly}</small>}
        </div>
        <button
          class="btn"
          disabled={(p.game === 'quiz' && !p.canPlay) || p.busy}
          onClick={p.onCreate}
        >
          {p.busy ? t.connecting : t.createRoom}
        </button>
        <button class="btn" disabled={!p.canPlay && p.game === 'quiz'} onClick={p.onJoin}>
          {t.joinRoom}
        </button>
        {p.game === 'hand' ? (
          <button class="btn secondary" onClick={p.onBot}>
            🤖 {t.handVsBot}
          </button>
        ) : (
          <button class="btn secondary" disabled={!p.canPlay} onClick={p.onLocal}>
            {t.localPlay}
          </button>
        )}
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
