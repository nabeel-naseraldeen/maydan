import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameState, Seat } from '../game';
import type { Bank } from '../content/bank';
import { isHandRoom, isURoom, type RoomBackend, type RoomState } from '../net/types';
import type { GameView } from '../ui/view';
import { OnlineController, saveRoom, type OnlineSnapshot } from './online';

export interface RoomEntry {
  code: string;
  seat: Seat;
  state: RoomState | null;
  version: number;
}

export function useOnlineGame(
  backend: RoomBackend,
  room: RoomEntry,
  bank: Bank,
  name: string,
): { view: GameView | null; snap: OnlineSnapshot } {
  const ctl = useMemo(
    () =>
      new OnlineController(
        backend,
        room.code,
        room.seat,
        isHandRoom(room.state) || isURoom(room.state) ? null : (room.state as GameState | null),
        room.version,
        { bank, name },
      ),
    [backend, room],
  );
  const [snap, setSnap] = useState(ctl.snap);
  const [shown, setShown] = useState<NonNullable<GameView['reactions']>['shown']>([null, null]);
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
  const view: GameView | null = snap.state
    ? {
        state: snap.state,
        mySeats: [snap.seat],
        send: (seat, intent) => ctl.send(seat, intent),
        hostNow: ctl.hostNow,
        mode: 'online',
        online: { code: snap.code, opponentConnected: snap.opponentConnected, paused: snap.paused },
        reactions: { send: (emoji) => void ctl.react(emoji), shown },
      }
    : null;
  return { view, snap };
}
