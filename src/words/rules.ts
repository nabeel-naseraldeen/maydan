/** إنسان، حيوان، نبات، جماد: rule values, kept in one place. */
export const WORDS_RULES = {
  /** Time to write all answers. */
  writeMs: 90_000,
  /** After «ستوب!» the other player has this long to finish. */
  stopGraceMs: 5_000,
  /** Time to accept or reject the other player's unknown words. */
  reviewMs: 25_000,
  /** Pause on the round result before the next letter. */
  roundEndMs: 10_000,
  unique: 10,
  same: 5,
  stopBonus: 5,
  maxLength: 24,
  minCategories: 3,
} as const;

export const WORDS_CATEGORIES = ['person', 'animal', 'plant', 'thing', 'country', 'food'] as const;
export type CatId = (typeof WORDS_CATEGORIES)[number];
export const DEFAULT_CATEGORIES: CatId[] = ['person', 'animal', 'plant', 'thing', 'country'];

/** Letters a round can use; ث ذ ض ظ are left out (too few words in some categories). */
export const WORDS_LETTERS = [
  'ا',
  'ب',
  'ت',
  'ج',
  'ح',
  'خ',
  'د',
  'ر',
  'ز',
  'س',
  'ش',
  'ص',
  'ط',
  'ع',
  'غ',
  'ف',
  'ق',
  'ك',
  'ل',
  'م',
  'ن',
  'ه',
  'و',
  'ي',
] as const;

/** Match lengths the players can choose (letters). */
export const WORDS_ROUND_CHOICES = [3, 5, 7] as const;

export const wordsRounds = (n: unknown): number =>
  (WORDS_ROUND_CHOICES as readonly unknown[]).includes(n) ? (n as number) : 5;

export const isCat = (c: unknown): c is CatId =>
  (WORDS_CATEGORIES as readonly unknown[]).includes(c);

/** Valid categories in the standard order, or the defaults when fewer than the minimum. */
export function wordsCats(cats: unknown): CatId[] {
  const list = Array.isArray(cats) ? WORDS_CATEGORIES.filter((c) => cats.includes(c)) : [];
  return list.length >= WORDS_RULES.minCategories ? list : [...DEFAULT_CATEGORIES];
}

/** How a letter is shown on its own: «ه» alone looks like the digit ٥, so it is written «هـ». */
export const showLetter = (l: string): string => (l === 'ه' ? 'هـ' : l);
