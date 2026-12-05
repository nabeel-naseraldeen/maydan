import { WORDS_LETTERS } from '../words/rules';

/**
 * إنسان حيوان: the letters this device dealt lately, so a new match does not
 * bring back the letters of the last one. Kept on the device that deals (the
 * room creator, or the phone playing أبو ميدان).
 */
const KEY = 'maydan.wordsLetters';
const letters: readonly string[] = WORDS_LETTERS;

export function recentLetters(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((l): l is string => letters.includes(l)) : [];
  } catch {
    return [];
  }
}

export function rememberLetter(letter: string): void {
  if (!letters.includes(letter)) return;
  try {
    const next = [...recentLetters().filter((l) => l !== letter), letter].slice(
      -(letters.length - 1),
    );
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode: letters still never repeat within a match
  }
}
