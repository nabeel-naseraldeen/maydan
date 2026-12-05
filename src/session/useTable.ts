import { useEffect, useMemo, useState } from 'preact/hooks';
import type { RoomBackend } from '../net/types';
import type { ShownReaction } from '../ui/view';
import {
  TableOnlineController,
  type CardGame,
  type CardMatch,
  type TableSnapshot,
} from './cardRoom';
import { saveRoom } from './online';
import type { RoomEntry } from './useOnline';

/** What a card table screen needs, online or against the computer. */
export interface TableGameView<V, I, R> {
  view: V | null;
  snap: TableSnapshot<V, R>;
  send: (intent: I) => void;
  newMatch: () => void;
  hostNow: () => number;
  reactions: {
    send: (key: string) => void;
    shown: [ShownReaction | null, ShownReaction | null];
  };
}

/** Runs one device's side of an online card room for the UI. */
export function useTableGame<S extends CardMatch, V extends CardMatch, I, R extends string>(
  game: CardGame<S, V, I, R>,
  backend: RoomBackend,
  room: RoomEntry,
  name: string,
): TableGameView<V, I, R> {
  const ctl = useMemo(() => {
    const st = room.state as unknown as V | null;
    const view = st && (st as CardMatch).game === game.tag ? st : null;
    return new TableOnlineController(game, backend, room.code, room.seat, view, room.version, {
      name,
    });
  }, [backend, room]);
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
