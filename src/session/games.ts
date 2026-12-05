import {
  applyIntent,
  cryptoRandom,
  dealRound,
  newLobby,
  startMatch,
  timeoutTurn,
  viewFor,
  type HandIntent,
  type HandState,
  type HandView,
  type RejectReason,
} from '../hand';
import {
  applyUIntent,
  dealURound,
  newULobby,
  startUMatch,
  timeoutUTurn,
  uRounds,
  uViewFor,
  type UIntent,
  type URejectReason,
  type UState,
  type UView,
} from '../u';
import type { CardGame } from './cardRoom';
import { HAND_BRAIN, makeUBrain } from './botBrains';

/** Saudi Hand: keeps its original message names so older versions still play with newer ones. */
export const HAND_GAME: CardGame<HandState, HandView, HandIntent, RejectReason> = {
  tag: 'hand',
  msg: {
    view: 'handView',
    intent: 'handIntent',
    reject: 'handReject',
    lost: 'handLost',
    hello: 'handHello',
  },
  store: 'maydan.hand.',
  newLobby,
  start: startMatch,
  apply: applyIntent,
  timeout: timeoutTurn,
  nextRound: dealRound,
  viewFor,
  random: cryptoRandom,
  bot: () => HAND_BRAIN,
};

export const U_GAME: CardGame<UState, UView, UIntent, URejectReason> = {
  tag: 'u',
  msg: { view: 'uView', intent: 'uIntent', reject: 'uReject', lost: 'uLost', hello: 'uHello' },
  store: 'maydan.u.',
  newLobby: newULobby,
  start: startUMatch,
  apply: applyUIntent,
  timeout: timeoutUTurn,
  nextRound: dealURound,
  viewFor: uViewFor,
  random: cryptoRandom,
  bot: () => makeUBrain(),
  fromView: (v) => ({ rounds: uRounds(v.rounds) }),
};
