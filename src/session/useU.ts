import type { RoomBackend } from '../net/types';
import { U_GAME } from './games';
import type { UGameView } from './useBotU';
import type { RoomEntry } from './useOnline';
import { useTableGame } from './useTable';

/** Runs one device's side of an online U room for the UI. */
export const useUGame = (backend: RoomBackend, room: RoomEntry, name: string): UGameView =>
  useTableGame(U_GAME, backend, room, name);
