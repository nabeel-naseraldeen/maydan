import { useMemo } from 'preact/hooks';
import type { RoomBackend } from '../net/types';
import {
  wordsCats,
  wordsRounds,
  type CatId,
  type WordsIntent,
  type WordsRejectReason,
  type WordsView,
} from '../words';
import { makeWordsBrain } from './botBrains';
import { WORDS_GAME } from './games';
import { useBotTable } from './useBotTable';
import type { RoomEntry } from './useOnline';
import { useTableGame, type TableGameView } from './useTable';

export type WordsGameView = TableGameView<WordsView, WordsIntent, WordsRejectReason>;

/** Runs one device's side of an online إنسان حيوان room for the UI. */
export const useWordsGame = (backend: RoomBackend, room: RoomEntry, name: string): WordsGameView =>
  useTableGame(WORDS_GAME, backend, room, name);

/** A match against the computer, entirely on this device (works offline). */
export function useBotWords(
  name: string,
  botName: string,
  rounds: number,
  cats: CatId[],
): WordsGameView {
  const brain = useMemo(() => makeWordsBrain(), []);
  return useBotTable(WORDS_GAME, brain, name, botName, {
    rounds: wordsRounds(rounds),
    cats: wordsCats(cats),
  });
}
