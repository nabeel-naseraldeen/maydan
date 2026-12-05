import { useState } from 'preact/hooks';
import { UCardBack } from './u/UCard';
import { URoundsDialog } from './u/URoundsDialog';
import { WordsSetup } from './words/WordsSetup';
import type { CatId } from '../../words/rules';
import { t } from '../strings';
import { Emote } from './Emote';
import { useAppUpdate } from '../useAppUpdate';
import type { GameKind } from '../settings';
import type { Invite } from '../../net/types';
import { Greeting } from './Greeting';

export interface HomeProps {
  name: string;
  onName: (name: string) => void;
  online: boolean;
  onlineConfigured: boolean;
  canPlay: boolean;
  /** Create a room; for U with the chosen number of rounds, for إنسان حيوان also the categories. */
  onCreate: (rounds?: number, cats?: CatId[]) => void;
  onJoin: () => void;
  onLocal: () => void;
  onBot: (rounds?: number, cats?: CatId[]) => void;
  onSettings: () => void;
  onBadges: () => void;
  notice?: string;
  busy: boolean;
  rejoin: string | null;
  onRejoin: () => void;
  onForget: () => void;
  game: GameKind;
  onGame: (g: GameKind) => void;
  /** The last U match length chosen. */
  uRounds: number;
  /** The last إنسان حيوان settings. */
  words: { rounds: number; cats: CatId[] };
  /** Friends (absent without an online backend). */
  onFriends?: () => void;
  friendsOnline: number;
  invites: Invite[];
  onAcceptInvite: (i: Invite) => void;
  onDismissInvite: (i: Invite) => void;
}

const GAME_NAMES: Record<Invite['game'], string> = {
  quiz: t.quizGame,
  hand: t.handGame,
  u: t.uGame,
  words: t.wGame,
};

export function Home(p: HomeProps) {
  const update = useAppUpdate();
  // U asks how many rounds before the room or the match against the computer starts
  const [askRounds, setAskRounds] = useState<'create' | 'bot' | null>(null);
  const asks = p.game === 'u' || p.game === 'words';
  const create = () => (asks ? setAskRounds('create') : p.onCreate());
  const bot = () => (asks ? setAskRounds('bot') : p.onBot());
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
        {p.invites.slice(0, 2).map((i) => (
          <div key={i.id} class="banner invite stack" style={{ maxWidth: 'none' }} role="status">
            <span>{t.invitedYou(i.fromName || t.noName, GAME_NAMES[i.game])}</span>
            <div class="row" style={{ justifyContent: 'center' }}>
              <button class="btn" disabled={p.busy} onClick={() => p.onAcceptInvite(i)}>
                {t.acceptInvite}
              </button>
              <button class="btn secondary" onClick={() => p.onDismissInvite(i)}>
                {t.dismissInvite}
              </button>
            </div>
          </div>
        ))}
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
            <button
              class="game-tile words"
              aria-pressed={p.game === 'words'}
              onClick={() => p.onGame('words')}
            >
              <span class="w-tile-letter" aria-hidden="true">
                ب
              </span>
              <b>{t.wGame}</b>
              <small>{t.wGameSub}</small>
            </button>
          </div>
        </div>
        <div class="game-actions stack">
          <button
            class="btn"
            disabled={(p.game === 'quiz' && !p.canPlay) || p.busy}
            onClick={create}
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
            <button class="btn secondary" onClick={bot}>
              🧔🏽 {t.handVsBot}
            </button>
          ) : (
            <button class="btn secondary" disabled={!p.canPlay} onClick={p.onLocal}>
              {t.localPlay}
            </button>
          )}
        </div>
        <div class={`home-footer ${p.onFriends ? 'three' : ''}`}>
          {p.onFriends && (
            <button class="btn secondary small friends-btn" onClick={p.onFriends}>
              👥 {t.friends}
              {p.friendsOnline > 0 && <span class="friends-dot">{p.friendsOnline}</span>}
            </button>
          )}
          <button class="btn secondary small" onClick={p.onBadges}>
            🏅 {t.badges}
          </button>
          <button class="btn secondary small" onClick={p.onSettings}>
            ⚙️ {t.settings}
          </button>
        </div>
        {!p.onlineConfigured && <small class="muted">{t.onlineUnavailable}</small>}
      </div>
      {askRounds && p.game === 'words' && (
        <WordsSetup
          current={p.words}
          onCancel={() => setAskRounds(null)}
          onPick={({ rounds, cats }) => {
            const action = askRounds;
            setAskRounds(null);
            if (action === 'create') p.onCreate(rounds, cats);
            else p.onBot(rounds, cats);
          }}
        />
      )}
      {askRounds && p.game === 'u' && (
        <URoundsDialog
          current={p.uRounds}
          onCancel={() => setAskRounds(null)}
          onPick={(n) => {
            const action = askRounds;
            setAskRounds(null);
            if (action === 'create') p.onCreate(n);
            else p.onBot(n);
          }}
        />
      )}
    </div>
  );
}
