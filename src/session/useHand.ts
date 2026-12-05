import type { HandIntent, HandView, RejectReason } from '../hand';
import type { RoomBackend } from '../net/types';
import { HAND_GAME } from './games';
import type { RoomEntry } from './useOnline';
import { useTableGame, type TableGameView } from './useTable';

export type HandGameView = TableGameView<HandView, HandIntent, RejectReason>;

/** Runs one device's side of an online Saudi Hand room for the UI. */
export const useHandGame = (backend: RoomBackend, room: RoomEntry, name: string): HandGameView =>
  useTableGame(HAND_GAME, backend, room, name);
