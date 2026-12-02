import type { GameState, Seat } from '../game';

export const PRAISE = [
  'أحسنت!',
  'إجابة رائعة!',
  'ممتاز!',
  'ما شاء الله عليك!',
  'كفو!',
  'ضربة معلم!',
  'عبقري!',
  'تمام التمام!',
];
export const ENCOURAGE = [
  'ولا يهمك، الجاية لك!',
  'قريبة! حاول في التالية',
  'معلش، السؤال صعب',
  'لا بأس، ما زالت المباراة طويلة',
  'ركّز، أنت قادر!',
  'الخطأ طريق الصواب',
];
export const STEAL = ['سرقة موفقة!', 'خطفتها!', 'من تحت أنفه!', 'سرقة محترفين!'];
export const COMEBACK = [
  'ما زالت الفرصة قائمة، العودة ممكنة!',
  'لا تستسلم، الأسئلة الكبيرة لم تنتهِ!',
  'المباراة لم تُحسم بعد، هيا!',
];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pick a phrase deterministically, so both devices show the same one without syncing. */
export const pickPhrase = (list: readonly string[], key: string): string =>
  list[hash(key) % list.length];

/** Phrase for the tile just revealed, or null if there is no reveal. */
export function revealPhrase(state: GameState): string | null {
  const rv = state.reveal;
  if (!rv) return null;
  const tile = state.columns[rv.col].tiles[rv.row];
  const key = `${tile.question.id}:${state.round}`;
  if (rv.scoredBy === null) return pickPhrase(ENCOURAGE, key);
  const stolen =
    rv.picks.length > 1 && rv.picks[0].seat !== rv.scoredBy && state.config?.mode !== 'buzzer';
  return pickPhrase(stolen ? STEAL : PRAISE, key);
}

/**
 * The trailing seat once at most a quarter of the tiles remain (null if level or too early).
 * The UI shows the comeback message the first time this becomes non-null in a match.
 */
export function comebackSeat(state: GameState): Seat | null {
  if (state.phase !== 'board') return null;
  const tiles = state.columns.flatMap((c) => c.tiles);
  const open = tiles.filter((t) => !t.closed).length;
  if (tiles.length === 0 || open === 0 || open > tiles.length / 4) return null;
  const [a, b] = state.scores;
  if (a === b) return null;
  return a < b ? 0 : 1;
}
