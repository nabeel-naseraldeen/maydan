import { UCardBack } from './u/UCard';
import { t } from '../strings';
import { Emote } from './Emote';
import { useAppUpdate } from '../useAppUpdate';
import type { GameKind } from '../settings';
import { Greeting } from './Greeting';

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
          width={64}
          height={64}
        />
        <h1 class="logo display">{t.appName}</h1>
      </div>
      <Greeting name={p.name} />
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
        <div class="stack" style={{ gap: '8px' }}>
          <span class="home-label">{t.chooseGame}</span>
          <div class="game-tiles" role="group" aria-label={t.chooseGame}>
            <button
              class="game-tile quiz"
              aria-pressed={p.game === 'quiz'}
              onClick={() => p.onGame('quiz')}
            >
              <Emote emoji="🧠" size={52} />
              <b>{t.quizGame}</b>
              <small>{t.quizGameSub}</small>
            </button>
            <button
              class="game-tile hand"
              aria-pressed={p.game === 'hand'}
              onClick={() => p.onGame('hand')}
            >
              <Emote emoji="🃏" size={52} />
              <b>{t.handGame}</b>
              <small>{t.handOnlineOnly}</small>
            </button>
            <button class="game-tile u" aria-pressed={p.game === 'u'} onClick={() => p.onGame('u')}>
              <span class="u-tile-card" aria-hidden="true">
                <UCardBack />
              </span>
              <b class="latin">{t.uGame}</b>
              <small>{t.uGameSub}</small>
            </button>
          </div>
        </div>
        <div class="game-actions stack">
          <button
            class="btn"
            disabled={(p.game === 'quiz' && !p.canPlay) || p.busy}
            onClick={p.onCreate}
          >
            {p.busy ? t.connecting : t.createRoom}
          </button>
          <button
            class="btn secondary"
            disabled={!p.canPlay && p.game === 'quiz'}
            onClick={p.onJoin}
          >
            {t.joinRoom}
          </button>
          {p.game !== 'quiz' ? (
            <button class="btn secondary" onClick={p.onBot}>
              🧔🏽 {t.handVsBot}
            </button>
          ) : (
            <button class="btn secondary" disabled={!p.canPlay} onClick={p.onLocal}>
              {t.localPlay}
            </button>
          )}
        </div>
        <div class="home-footer">
          <button class="btn secondary small" onClick={p.onBadges}>
            🏅 {t.badges}
          </button>
          <button class="btn secondary small" onClick={p.onSettings}>
            ⚙️ {t.settings}
          </button>
        </div>
        {!p.onlineConfigured && <small class="muted">{t.onlineUnavailable}</small>}
      </div>
    </div>
  );
}
