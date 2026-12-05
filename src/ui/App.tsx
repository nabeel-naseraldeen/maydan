import { Backdrop } from './screens/Backdrop';
import { Splash } from './screens/Splash';
import { useFitScreen } from './fit';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bank } from '../content/shipped';
import { createGame, type GameConfig } from '../game';
import { categoriesFor } from '../content/bank';
import { getBackend } from '../net/backend';
import { createWithUniqueCode } from '../net/code';
import { forgetRoom, roomLikelyExpired, savedRoom } from '../session/online';
import { useOnlineGame, type RoomEntry } from '../session/useOnline';
import { roomGame, type RoomBackend } from '../net/types';
import { NeedsUpdate } from './screens/NeedsUpdate';
import { Join } from './screens/Join';
import { Lobby } from './screens/Lobby';
import { FriendsScreen } from './screens/Friends';
import { FriendsContext, useFriendsData, useRecordMatch } from './friends';
import type { Seat } from '../game';
import { t } from './strings';
import { failureMessage } from './failures';
import { markSeen } from '../content/seen';
import { shouldShowIosGuide, useApplyUpdateWhenIdle } from '../pwa';
import { IosGuide } from './screens/IosGuide';
import { useLocalGame } from '../session/local';
import { Game } from './screens/Game';
import { Home } from './screens/Home';
import { MatchSetup } from './screens/MatchSetup';
import { BadgesScreen } from './screens/Badges';
import { BadgeToast } from './screens/BadgeToast';
import { useProgress } from './useProgress';
import { SettingsScreen } from './screens/Settings';
import { HandTable } from './screens/hand/HandTable';
import { useHandGame } from '../session/useHand';
import { useUGame } from '../session/useU';
import { useBotU } from '../session/useBotU';
import { UTable } from './screens/u/UTable';
import { newULobby, uViewFor } from '../u';
import { newWordsLobby, wordsViewFor, type CatId, type WordsView } from '../words';
import { useBotWords, useWordsGame } from '../session/useWords';
import { WordsTable } from './screens/words/WordsTable';
import { loadLearnedWords, voteLearnedWords } from '../session/learnedWords';
import { useBotHand } from '../session/useBotHand';
import { newLobby, viewFor } from '../hand';
import { loadSettings, saveSettings, type Settings } from './settings';
import {
  CategoriesContext,
  DigitsContext,
  HapticsContext,
  SoundContext,
  type GameView,
} from './view';

type Screen =
  | { name: 'home'; notice?: string }
  | { name: 'settings' }
  | { name: 'setup'; online: boolean }
  | { name: 'badges' }
  | { name: 'friends' }
  | { name: 'local'; names: [string, string]; config: GameConfig }
  | { name: 'join'; error?: string }
  | { name: 'online'; room: RoomEntry }
  | { name: 'bot'; game: 'hand' | 'u' | 'words'; rounds?: number; cats?: CatId[] };

const backend: RoomBackend | null = getBackend();
loadLearnedWords(backend);

/** Higher total wins (lower in Hand, where points are bad). */
const byTotals = (t: [number, number], lowWins = false): Seat | 'draw' =>
  t[0] === t[1] ? 'draw' : t[0] > t[1] !== lowWins ? 0 : 1;

export function useOnline(): boolean {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Remember the questions on each new board so later boards prefer fresh ones. */
function useMarkSeen(view: GameView) {
  const { round, columns } = view.state;
  useEffect(() => {
    if (columns.length > 0) markSeen(columns.flatMap((c) => c.tiles.map((t) => t.question.id)));
  }, [round, columns.length]);
}

function LocalMatch({
  names,
  config,
  onLeave,
}: {
  names: [string, string];
  config: GameConfig;
  onLeave: () => void;
}) {
  const view = useLocalGame(bank, names, config);
  useMarkSeen(view);
  return <Game view={view} onLeave={onLeave} />;
}

function OnlineMatch({
  room,
  name,
  onLeave,
}: {
  room: RoomEntry;
  name: string;
  onLeave: () => void;
}) {
  const { view, snap } = useOnlineGame(backend!, room, bank, name);
  const quizEnded = view?.state.phase === 'ended';
  useRecordMatch(
    backend?.friends,
    snap.code,
    'quiz',
    snap.seat,
    quizEnded,
    view && quizEnded ? byTotals(view.state.scores) : null,
  );
  if (snap.error) {
    return (
      <div class="screen center">
        <div class="banner error" role="alert">
          {failureMessage(snap.error)}
        </div>
        <button class="btn secondary" onClick={onLeave}>
          {t.home}
        </button>
      </div>
    );
  }
  if (!view) return <div class="screen center">{t.connecting}</div>;
  // waiting room until the guest has joined (their name arrives with their first message)
  if (view.state.names[1] === '') {
    return <Lobby code={snap.code} game="quiz" onLeave={onLeave} />;
  }
  return <OnlineGame view={view} code={snap.code} onLeave={onLeave} />;
}

function HandMatch({
  room,
  name,
  onLeave,
}: {
  room: RoomEntry;
  name: string;
  onLeave: () => void;
}) {
  const g = useHandGame(backend!, room, name);
  const handEnded = g.view?.phase === 'ended';
  useRecordMatch(
    backend?.friends,
    g.snap.code,
    'hand',
    g.snap.seat,
    handEnded,
    g.view && handEnded ? byTotals(g.view.totals, true) : null,
  );
  if (g.snap.error) {
    return (
      <div class="screen center">
        <div class="banner error" role="alert">
          {failureMessage(g.snap.error)}
        </div>
        <button class="btn secondary" onClick={onLeave}>
          {t.home}
        </button>
      </div>
    );
  }
  if (!g.view) return <div class="screen center">{t.connecting}</div>;
  if (g.view.phase === 'lobby' && !g.snap.lost)
    return <Lobby code={g.snap.code} game="hand" onLeave={onLeave} />;
  return <HandTable g={g} code={g.snap.code} onLeave={onLeave} />;
}

function BotMatch({ name, onLeave }: { name: string; onLeave: () => void }) {
  const g = useBotHand(name, t.handBotName);
  if (!g.view || g.view.phase === 'lobby') return <div class="screen center">{t.connecting}</div>;
  return <HandTable g={g} code={g.snap.code} onLeave={onLeave} bot />;
}

function UMatch({ room, name, onLeave }: { room: RoomEntry; name: string; onLeave: () => void }) {
  const g = useUGame(backend!, room, name);
  const uEnded = g.view?.phase === 'ended';
  useRecordMatch(
    backend?.friends,
    g.snap.code,
    'u',
    g.snap.seat,
    uEnded,
    g.view && uEnded ? byTotals(g.view.totals) : null,
  );
  if (g.snap.error) {
    return (
      <div class="screen center">
        <div class="banner error" role="alert">
          {failureMessage(g.snap.error)}
        </div>
        <button class="btn secondary" onClick={onLeave}>
          {t.home}
        </button>
      </div>
    );
  }
  if (!g.view) return <div class="screen center">{t.connecting}</div>;
  if (g.view.phase === 'lobby' && !g.snap.lost)
    return <Lobby code={g.snap.code} game="u" onLeave={onLeave} />;
  return <UTable g={g} code={g.snap.code} onLeave={onLeave} />;
}

function UBotMatch({
  name,
  rounds,
  onLeave,
}: {
  name: string;
  rounds: number;
  onLeave: () => void;
}) {
  const g = useBotU(name, t.handBotName, rounds);
  if (!g.view || g.view.phase === 'lobby') return <div class="screen center">{t.connecting}</div>;
  return <UTable g={g} code={g.snap.code} onLeave={onLeave} bot />;
}

function WordsMatch({
  room,
  name,
  onLeave,
}: {
  room: RoomEntry;
  name: string;
  onLeave: () => void;
}) {
  const g = useWordsGame(backend!, room, name);
  const v = g.view as WordsView | null;
  const wEnded = v?.phase === 'ended';
  useRecordMatch(
    backend?.friends,
    g.snap.code,
    'words',
    g.snap.seat,
    wEnded,
    v && wEnded ? byTotals(v.totals) : null,
  );
  // the room creator sends one vote for each new word a player accepted
  const voted = useRef<number | null>(null);
  useEffect(() => {
    if (!v || g.snap.seat !== 0) return;
    // rounds finished before this screen opened (a resumed match) were voted on then
    if (voted.current === null || voted.current > v.results.length)
      voted.current = v.results.length;
    while (voted.current < v.results.length)
      voteLearnedWords(backend!, g.snap.code, v.results[voted.current++]);
  }, [v?.results.length]);
  if (g.snap.error) {
    return (
      <div class="screen center">
        <div class="banner error" role="alert">
          {failureMessage(g.snap.error)}
        </div>
        <button class="btn secondary" onClick={onLeave}>
          {t.home}
        </button>
      </div>
    );
  }
  if (!g.view) return <div class="screen center">{t.connecting}</div>;
  if (g.view.phase === 'lobby' && !g.snap.lost)
    return <Lobby code={g.snap.code} game="words" onLeave={onLeave} />;
  return <WordsTable g={g} code={g.snap.code} onLeave={onLeave} />;
}

function WordsBotMatch({
  name,
  rounds,
  cats,
  onLeave,
}: {
  name: string;
  rounds: number;
  cats: CatId[];
  onLeave: () => void;
}) {
  const g = useBotWords(name, t.handBotName, rounds, cats);
  if (!g.view || g.view.phase === 'lobby') return <div class="screen center">{t.connecting}</div>;
  return <WordsTable g={g} code={g.snap.code} onLeave={onLeave} bot />;
}

function OnlineGame({
  view,
  code,
  onLeave,
}: {
  view: GameView;
  code: string;
  onLeave: () => void;
}) {
  useMarkSeen(view);
  const { info, toast, dismiss } = useProgress(view, code);
  return (
    <>
      <Game view={{ ...view, progress: info }} onLeave={onLeave} room={code} />
      {toast && <BadgeToast badge={toast} onDone={dismiss} />}
    </>
  );
}

const JOIN_ERRORS = { not_found: t.roomNotFound, full: t.roomFull, expired: t.roomExpired };

export function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [splash, setSplash] = useState(true);
  useFitScreen();
  const online = useOnline();
  // friends: polled on the screens that show them, and during online matches (online dot)
  const friends = useFriendsData(
    backend?.friends,
    settings.name,
    online && ['home', 'friends', 'online'].includes(screen.name),
  );
  // the shortest match needs 4 categories
  const canPlay = categoriesFor(bank, 3).length >= 4;
  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };
  const home = () => setScreen({ name: 'home' });
  /** Keep the match settings just chosen for next time. */
  const remember = (rounds?: number, cats?: CatId[]) => {
    if (rounds === undefined) return;
    if (settings.game === 'words')
      update({ wordsRounds: rounds, wordsCats: cats ?? settings.wordsCats });
    else update({ uRounds: rounds });
  };
  const categories = useMemo(() => bank.categories, []);
  const [iosGuide, setIosGuide] = useState(() => shouldShowIosGuide(settings.iosGuideDismissed));
  // New versions are applied only outside a match (home or settings screens).
  useApplyUpdateWhenIdle(
    screen.name === 'home' || screen.name === 'settings' || screen.name === 'badges',
  );
  const [busy, setBusy] = useState(false);
  const [rejoin, setRejoin] = useState(savedRoom);
  const playerName = settings.name.trim() || t.player1;

  /** Common checks before any online action; returns an Arabic message if it cannot start. */
  const onlineBlocker = (): string | null => {
    if (!navigator.onLine) return t.needInternet;
    if (!backend) return t.onlineUnavailable;
    return null;
  };

  const createRoom = async (config: GameConfig) => {
    const blocked = onlineBlocker();
    if (blocked) return setScreen({ name: 'home', notice: blocked });
    setBusy(true);
    try {
      const state = createGame(
        categoriesFor(bank, config.tiers).map((c) => c.id),
        [settings.name.trim() || t.player1, ''],
        config,
      );
      const code = await createWithUniqueCode((c) => backend!.createRoom(c, state));
      setScreen({ name: 'online', room: { code, seat: 0, state, version: 1 } });
    } catch (err) {
      setScreen({ name: 'home', notice: failureMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  /** A Hand or U room: its stored state is the guest's view of an empty lobby. */
  const createCardRoom = async (game: 'hand' | 'u' | 'words', rounds = 0, cats?: CatId[]) => {
    const blocked = onlineBlocker();
    if (blocked) return setScreen({ name: 'home', notice: blocked });
    setBusy(true);
    try {
      const state =
        game === 'u'
          ? uViewFor(newULobby([playerName, ''], rounds), 1)
          : game === 'words'
            ? wordsViewFor(newWordsLobby([playerName, ''], rounds, cats), 1)
            : viewFor(newLobby([playerName, '']), 1);
      const code = await createWithUniqueCode((c) => backend!.createRoom(c, state));
      setScreen({ name: 'online', room: { code, seat: 0, state, version: 1 } });
    } catch (err) {
      setScreen({ name: 'home', notice: failureMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (code: string, from: 'join' | 'home') => {
    const blocked = onlineBlocker();
    if (blocked)
      return setScreen(
        from === 'join' ? { name: 'join', error: blocked } : { name: 'home', notice: blocked },
      );
    setBusy(true);
    try {
      const res = await backend!.joinRoom(code);
      if (res.ok) {
        setScreen({
          name: 'online',
          room: { code, seat: res.seat, state: res.state, version: res.version },
        });
        return;
      }
      const saved = savedRoom();
      const expired =
        res.error === 'expired' ||
        (res.error === 'not_found' && saved?.code === code && roomLikelyExpired(saved));
      const error = expired ? t.roomExpired : JOIN_ERRORS[res.error];
      if (expired || res.error === 'not_found') {
        if (saved?.code === code) forgetRoom();
        setRejoin(null);
      }
      setScreen(from === 'join' ? { name: 'join', error } : { name: 'home', notice: error });
    } catch (err) {
      setScreen(
        from === 'join'
          ? { name: 'join', error: failureMessage(err) }
          : { name: 'home', notice: failureMessage(err) },
      );
    } finally {
      setBusy(false);
    }
  };

  const leaveOnline = () => {
    setRejoin(savedRoom());
    home();
  };

  let body;
  switch (screen.name) {
    case 'settings':
      body = (
        <SettingsScreen
          digits={settings.digits}
          onDigits={(digits) => update({ digits })}
          sound={settings.sound}
          onSound={(sound) => update({ sound })}
          haptics={settings.haptics}
          onHaptics={(haptics) => update({ haptics })}
          onBack={home}
        />
      );
      break;
    case 'badges':
      body = <BadgesScreen onBack={home} />;
      break;
    case 'friends':
      body = (
        <FriendsScreen
          lastRoom={rejoin && !roomLikelyExpired(rejoin) ? rejoin.code : null}
          online={online}
          onBack={home}
        />
      );
      break;
    case 'setup':
      body = (
        <MatchSetup
          online={screen.online}
          bank={bank}
          firstName={settings.name}
          busy={busy}
          onBack={home}
          onStart={({ names, config }) =>
            screen.online ? void createRoom(config) : setScreen({ name: 'local', names, config })
          }
        />
      );
      break;
    case 'local':
      body = <LocalMatch names={screen.names} config={screen.config} onLeave={home} />;
      break;
    case 'join':
      body = (
        <Join
          busy={busy}
          error={screen.error}
          onBack={home}
          onJoin={(code) => void joinRoom(code, 'join')}
        />
      );
      break;
    case 'bot':
      body =
        screen.game === 'words' ? (
          <WordsBotMatch
            name={playerName}
            rounds={screen.rounds ?? 5}
            cats={screen.cats ?? settings.wordsCats}
            onLeave={home}
          />
        ) : screen.game === 'u' ? (
          <UBotMatch name={playerName} rounds={screen.rounds ?? 0} onLeave={home} />
        ) : (
          <BotMatch name={playerName} onLeave={home} />
        );
      break;
    case 'online':
      switch (roomGame(screen.room.state)) {
        case 'hand':
          body = <HandMatch room={screen.room} name={playerName} onLeave={leaveOnline} />;
          break;
        case 'u':
          body = <UMatch room={screen.room} name={playerName} onLeave={leaveOnline} />;
          break;
        case 'words':
          body = <WordsMatch room={screen.room} name={playerName} onLeave={leaveOnline} />;
          break;
        case 'unknown':
          body = <NeedsUpdate onHome={leaveOnline} />;
          break;
        default:
          body = <OnlineMatch room={screen.room} name={playerName} onLeave={leaveOnline} />;
      }
      break;
    default:
      body = (
        <Home
          name={settings.name}
          onName={(name) => update({ name })}
          online={online}
          onlineConfigured={backend !== null}
          canPlay={canPlay}
          busy={busy}
          notice={screen.notice}
          rejoin={rejoin && !roomLikelyExpired(rejoin) ? rejoin.code : null}
          onRejoin={() => rejoin && void joinRoom(rejoin.code, 'home')}
          onForget={() => {
            forgetRoom();
            setRejoin(null);
          }}
          game={settings.game}
          onGame={(game) => update({ game })}
          onCreate={(rounds, cats) => {
            remember(rounds, cats);
            const blocked = onlineBlocker();
            if (!blocked && settings.game !== 'quiz')
              return void createCardRoom(settings.game, rounds ?? 0, cats);
            setScreen(
              blocked ? { name: 'home', notice: blocked } : { name: 'setup', online: true },
            );
          }}
          onJoin={() => {
            const blocked = onlineBlocker();
            setScreen(blocked ? { name: 'home', notice: blocked } : { name: 'join' });
          }}
          onLocal={() => setScreen({ name: 'setup', online: false })}
          onBot={(rounds, cats) => {
            remember(rounds, cats);
            const game = settings.game === 'quiz' ? 'hand' : settings.game;
            setScreen({ name: 'bot', game, rounds, cats });
          }}
          uRounds={settings.uRounds}
          words={{ rounds: settings.wordsRounds, cats: settings.wordsCats }}
          onSettings={() => setScreen({ name: 'settings' })}
          onBadges={() => setScreen({ name: 'badges' })}
          onFriends={friends ? () => setScreen({ name: 'friends' }) : undefined}
          friendsOnline={friends?.friends.filter((f) => f.online).length ?? 0}
          invites={friends?.invites ?? []}
          onAcceptInvite={(i) => {
            friends?.dismiss(i.id);
            const blocked = onlineBlocker();
            if (blocked) return setScreen({ name: 'home', notice: blocked });
            void joinRoom(i.room, 'home');
          }}
          onDismissInvite={(i) => friends?.dismiss(i.id)}
        />
      );
  }

  return (
    <HapticsContext.Provider value={settings.haptics}>
      <SoundContext.Provider value={settings.sound}>
        <DigitsContext.Provider value={settings.digits}>
          <CategoriesContext.Provider value={categories}>
            <FriendsContext.Provider value={friends}>
              {!['local', 'online', 'bot'].includes(screen.name) && <Backdrop />}
              {body}
              {splash && <Splash sound={settings.sound} onDone={() => setSplash(false)} />}
              {iosGuide && (
                <IosGuide
                  onDismiss={() => {
                    setIosGuide(false);
                    update({ iosGuideDismissed: true });
                  }}
                />
              )}
            </FriendsContext.Provider>
          </CategoriesContext.Provider>
        </DigitsContext.Provider>
      </SoundContext.Provider>
    </HapticsContext.Provider>
  );
}
