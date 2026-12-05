import type { RoomBackend } from '../net/types';
import { addLearnedWords, normalizeWord, type WordsRoundResult } from '../words';

const CACHE = 'maydan.learnedWords';

/** Load the learned words: the cached copy now, then a fresh copy when online. */
export function loadLearnedWords(backend: RoomBackend | null): void {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE) ?? '[]');
    if (Array.isArray(cached)) addLearnedWords(cached);
  } catch {
    // no cache yet
  }
  backend
    ?.learnedWords?.()
    .then((list) => {
      addLearnedWords(list);
      try {
        localStorage.setItem(CACHE, JSON.stringify(list));
      } catch {
        // storage full: the words still count this session
      }
    })
    .catch(() => {
      // offline: the cached copy is enough
    });
}

/** Host: send one vote for each unknown word a player accepted this round. */
export function voteLearnedWords(
  backend: RoomBackend,
  code: string,
  result: WordsRoundResult,
): void {
  for (const { cat, word } of result.learned) {
    backend.learnWord?.(code, cat, normalizeWord(word)).catch(() => {
      // a lost vote only slows the list down
    });
  }
}
