import { WORD_LISTS } from './lists';
import { normalizeWord, startsWithLetter, within, wordKey } from './normalize';
import { WORDS_CATEGORIES, type CatId } from './rules';

interface CatDict {
  /** key → the word as written in the list (for the computer's answers). */
  words: Map<string, string>;
}

const dicts = new Map<CatId, CatDict>();

function dict(cat: CatId): CatDict {
  let d = dicts.get(cat);
  if (!d) {
    d = { words: new Map() };
    for (const w of WORD_LISTS[cat].split(/\s+/)) if (w) add(d, w.replace(/_/g, ' '));
    dicts.set(cat, d);
  }
  return d;
}

function add(d: CatDict, word: string) {
  const k = wordKey(word);
  if (k.length >= 2 && !d.words.has(k)) d.words.set(k, word);
}

/** Words players accepted in enough matches; they count like the built-in ones. */
export function addLearnedWords(list: { cat: string; word: string }[]): void {
  for (const { cat, word } of list) {
    if ((WORDS_CATEGORIES as readonly string[]).includes(cat) && typeof word === 'string')
      add(dict(cat as CatId), word.slice(0, 24));
  }
}

/**
 * The list entry an answer stands for: its exact key, or one spelling slip
 * away (words of four letters or more), or null when the list does not know it.
 */
export function resolveWord(cat: CatId, answer: string): string | null {
  const k = wordKey(answer);
  if (!k) return null;
  const { words } = dict(cat);
  if (words.has(k)) return k;
  if (k.length < 4) return null;
  for (const w of words.keys()) if (w[0] === k[0] && within(k, w, 1)) return w;
  return null;
}

/** List words for a letter (as written), for the computer player. */
export function wordsFor(cat: CatId, letter: string): string[] {
  return [...dict(cat).words.values()].filter((w) => startsWithLetter(w, letter));
}

export const sameWord = (cat: CatId, a: string, b: string): boolean => {
  const ka = wordKey(a);
  const kb = wordKey(b);
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  const ra = resolveWord(cat, a);
  return ra !== null && ra === resolveWord(cat, b);
};

export { normalizeWord, startsWithLetter, wordKey };
