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
import { recentLetters, rememberLetter } from './letterHistory';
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
import {
  applyWordsIntent,
  dealWordsRound,
  newWordsLobby,
  startWordsMatch,
  timeoutWords,
  wordsCats,
  wordsRounds,
  wordsViewFor,
  type WordsIntent,
  type WordsRejectReason,
  type WordsState,
  type WordsView,
} from '../words';
import type { CardGame } from './cardRoom';
import { HAND_BRAIN, makeUBrain, makeWordsBrain } from './botBrains';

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

/** Remember a newly dealt letter on this device (see letterHistory). */
function noteLetter(before: WordsState, after: WordsState): WordsState {
  if (after.letter && (after.round !== before.round || after.letter !== before.letter))
    rememberLetter(after.letter);
  return after;
}

/** إنسان، حيوان، نبات، جماد: both players write at once; the room creator's device judges. */
export const WORDS_GAME: CardGame<WordsState, WordsView, WordsIntent, WordsRejectReason> = {
  tag: 'words',
  msg: { view: 'wView', intent: 'wIntent', reject: 'wReject', lost: 'wLost', hello: 'wHello' },
  store: 'maydan.words.',
  newLobby: (names) => ({ ...newWordsLobby(names), used: recentLetters() }),
  start: (s, random, now) => noteLetter(s, startWordsMatch(s, random, now)),
  apply: (s, seat, intent, random, now) => {
    const r = applyWordsIntent(s, seat, intent, random, now);
    return r.ok ? { ...r, state: noteLetter(s, r.state) } : r;
  },
  timeout: timeoutWords,
  nextRound: (s, random, now) => noteLetter(s, dealWordsRound(s, random, now)),
  viewFor: wordsViewFor,
  random: cryptoRandom,
  bot: () => makeWordsBrain(),
  fromView: (v) => ({ rounds: wordsRounds(v.rounds), cats: wordsCats(v.cats) }),
};
