import { useEffect, useMemo, useState } from 'preact/hooks';
import { bank } from '../content/shipped';
import { createGame, totalPicks } from '../game';
import { getBackend } from '../net/backend';
import { createWithUniqueCode } from '../net/code';
import { forgetRoom, roomLikelyExpired, savedRoom } from '../session/online';
import { useOnlineGame, type RoomEntry } from '../session/useOnline';
import type { RoomBackend } from '../net/types';
import { Join } from './screens/Join';
import { Lobby } from './screens/Lobby';
import { t } from './strings';
import { failureMessage } from './failures';
import { markSeen } from '../content/seen';
import { shouldShowIosGuide, useApplyUpdateWhenIdle } from '../pwa';
import { IosGuide } from './screens/IosGuide';
import { useLocalGame } from '../session/local';
import { Game } from './screens/Game';
import { Home } from './screens/Home';
import { LocalSetup } from './screens/LocalSetup';
import { SettingsScreen } from './screens/Settings';
import { loadSettings, saveSettings, type Settings } from './settings';
import { CategoriesContext, DigitsContext, SoundContext, type GameView } from './view';

type Screen =
  | { name: 'home'; notice?: string }
  | { name: 'settings' }
  | { name: 'local-setup' }
  | { name: 'local'; names: [string, string] }
  | { name: 'join'; error?: string }
  | { name: 'online'; room: RoomEntry };

const backend: RoomBackend | null = getBackend();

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

function LocalMatch({ names, onLeave }: { names: [string, string]; onLeave: () => void }) {
  const view = useLocalGame(bank, names);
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
  if (
    view.state.names[1] === '' &&
    view.state.phase === 'categories' &&
    view.state.picks.length === 0
  ) {
    return <Lobby code={snap.code} onLeave={onLeave} />;
  }
  return <OnlineGame view={view} onLeave={onLeave} />;
}

function OnlineGame({ view, onLeave }: { view: GameView; onLeave: () => void }) {
  useMarkSeen(view);
  return <Game view={view} onLeave={onLeave} />;
}

const JOIN_ERRORS = { not_found: t.roomNotFound, full: t.roomFull, expired: t.roomExpired };

export function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const online = useOnline();
  const canPlay = bank.categories.length >= totalPicks();
  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };
  const home = () => setScreen({ name: 'home' });
  const categories = useMemo(() => bank.categories, []);
  const [iosGuide, setIosGuide] = useState(() => shouldShowIosGuide(settings.iosGuideDismissed));
  // New versions are applied only outside a match (home or settings screens).
  useApplyUpdateWhenIdle(screen.name === 'home' || screen.name === 'settings');
  const [busy, setBusy] = useState(false);
  const [rejoin, setRejoin] = useState(savedRoom);
  const playerName = settings.name.trim() || t.player1;

  /** Common checks before any online action; returns an Arabic message if it cannot start. */
  const onlineBlocker = (): string | null => {
    if (!navigator.onLine) return t.needInternet;
    if (!backend) return t.onlineUnavailable;
    return null;
  };

  const createRoom = async () => {
    const blocked = onlineBlocker();
    if (blocked) return setScreen({ name: 'home', notice: blocked });
    setBusy(true);
    try {
      const state = createGame(
        bank.categories.map((c) => c.id),
        [settings.name.trim() || t.player1, ''],
      );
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
          onBack={home}
        />
      );
      break;
    case 'local-setup':
      body = (
        <LocalSetup
          firstName={settings.name}
          onBack={home}
          onStart={(names) => setScreen({ name: 'local', names })}
        />
      );
      break;
    case 'local':
      body = <LocalMatch names={screen.names} onLeave={home} />;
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
    case 'online':
      body = <OnlineMatch room={screen.room} name={playerName} onLeave={leaveOnline} />;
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
          onCreate={() => void createRoom()}
          onJoin={() => {
            const blocked = onlineBlocker();
            setScreen(blocked ? { name: 'home', notice: blocked } : { name: 'join' });
          }}
          onLocal={() => setScreen({ name: 'local-setup' })}
          onSettings={() => setScreen({ name: 'settings' })}
        />
      );
  }

  return (
    <SoundContext.Provider value={settings.sound}>
      <DigitsContext.Provider value={settings.digits}>
        <CategoriesContext.Provider value={categories}>
          {body}
          {iosGuide && (
            <IosGuide
              onDismiss={() => {
                setIosGuide(false);
                update({ iosGuideDismissed: true });
              }}
            />
          )}
        </CategoriesContext.Provider>
      </DigitsContext.Provider>
    </SoundContext.Provider>
  );
}
