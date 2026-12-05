import type { Seat } from '../game';
import type { HandIntent, HandState, HandView, RejectReason } from '../hand';
import type { RoomBackend } from '../net/types';
import {
  loadTableState,
  saveTableState,
  TableOnlineController,
  type TableSnapshot,
} from './cardRoom';
import { HAND_GAME } from './games';
import type { HandHostOptions } from './handHost';

export type HandSnapshot = TableSnapshot<HandView, RejectReason>;

export const saveFullState = (code: string, state: HandState, version: number) =>
  saveTableState(HAND_GAME.store, code, state, version);

export const loadFullState = (code: string) =>
  loadTableState<HandState>(HAND_GAME.store, HAND_GAME.tag, code);

/** One device's side of a Saudi Hand room (the shared card-room controller with Hand's rules). */
export class HandOnlineController extends TableOnlineController<
  HandState,
  HandView,
  HandIntent,
  RejectReason
> {
  constructor(
    backend: RoomBackend,
    code: string,
    seat: Seat,
    view: HandView | null,
    version: number,
    opts: { name: string; host?: HandHostOptions },
  ) {
    super(HAND_GAME, backend, code, seat, view, version, opts);
  }
}
