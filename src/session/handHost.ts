import type { HandIntent, HandState, RejectReason } from '../hand';
import { TableHostEngine, type TableHostOptions } from './cardRoom';
import { HAND_GAME } from './games';

export type HandHostOptions = TableHostOptions;

/** The Saudi Hand match on the host device (the shared card-room engine with Hand's rules). */
export class HandHostEngine extends TableHostEngine<HandState, HandIntent, RejectReason> {
  constructor(state: HandState, opts: HandHostOptions = {}) {
    super(HAND_GAME, state, opts);
  }
}
