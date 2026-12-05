import { useEffect, useMemo, useState } from 'preact/hooks';
import type { HandIntent, HandView } from '../hand';
import { isHandRoom, type RoomBackend } from '../net/types';
import type { ShownReaction } from '../ui/view';
import { HandOnlineController, type HandSnapshot } from './handOnline';
import { saveRoom } from './online';
import type { RoomEntry } from './useOnline';

export interface HandGameView {
  view: HandView | null;
  snap: HandSnapshot;
  send: (intent: HandIntent) => void;
  newMatch: () => void;
  hostNow: () => number;
  reactions: {
    send: (key: string) => void;
    shown: [ShownReaction | null, ShownReaction | null];
  };
}

/** Runs one device's side of an online Saudi Hand room for the UI. */
export function useHandGame(backend: RoomBackend, room: RoomEntry, name: string): HandGameView {
  const ctl = useMemo(
    () =>
      new HandOnlineController(
        backend,
        room.code,
        room.seat,
        isHandRoom(room.state) ? room.state : null,
        room.version,
        { name },
      ),
    [backend, room],
  );
  const [snap, setSnap] = useState(ctl.snap);
  const [shown, setShown] = useState<[ShownReaction | null, ShownReaction | null]>([null, null]);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const off = ctl.subscribeReactions((r) => {
      setShown((cur) => {
        const next = [...cur] as typeof cur;
        next[r.seat] = { emoji: r.emoji, id: r.id, icon: r.icon, label: r.label };
        return next;
      });
      timers.push(
        setTimeout(
          () =>
            setShown((cur) => {
              if (cur[r.seat]?.id !== r.id) return cur;
              const next = [...cur] as typeof cur;
              next[r.seat] = null;
              return next;
            }),
          2500,
        ),
      );
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, [ctl]);
  useEffect(() => {
    const off = ctl.subscribe((s) => {
      setSnap(s);
      saveRoom(s.code);
    });
    void ctl.start();
    return () => {
      off();
      ctl.close();
    };
  }, [ctl]);
  return {
    view: snap.view,
    snap,
    send: (intent) => ctl.send(intent),
    newMatch: () => ctl.newMatch(),
    hostNow: ctl.hostNow,
    reactions: { send: (key) => void ctl.react(key), shown },
  };
}
