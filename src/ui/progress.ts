import {
  configOf,
  LIFELINE_KINDS,
  loadoutOf,
  longestStreak,
  outcome,
  type GameState,
  type Seat,
} from '../game';

export interface Badge {
  id: string;
  icon: string;
  name: string;
  how: string;
}

/** Badges, in display order. Earned only in online matches (so a badge means "you", not "this phone"). */
export const BADGES: Badge[] = [
  { id: 'first_match', icon: '🎮', name: 'أول مباراة', how: 'أكمل أول مباراة عبر الإنترنت' },
  { id: 'first_win', icon: '🏆', name: 'أول فوز', how: 'افز بمباراة عبر الإنترنت' },
  { id: 'streak5', icon: '🔥', name: 'لا يُوقَف', how: 'أجب 5 إجابات صحيحة متتالية' },
  { id: 'golden', icon: '✨', name: 'صائد الذهب', how: 'أجب السؤال الذهبي إجابة صحيحة' },
  { id: 'no_lifeline_win', icon: '🧠', name: 'بلا مساعدة', how: 'افز دون استخدام أي وسيلة مساعدة' },
  { id: 'maps10', icon: '🗺️', name: 'خبير الخرائط', how: 'أجب 10 أسئلة خرائط إجابة صحيحة' },
  { id: 'buzzer5', icon: '⚡', name: 'الأسرع', how: 'افز بـ5 مباريات في نمط السرعة' },
  { id: 'steal800', icon: '🦊', name: 'السارق الكبير', how: 'اسرق سؤالاً من فئة 800 نقطة' },
  { id: 'long_win', icon: '🏅', name: 'نَفَس طويل', how: 'افز بمباراة طويلة' },
  { id: 'correct100', icon: '💯', name: 'المئة', how: 'أجب 100 إجابة صحيحة إجمالاً' },
  {
    id: 'all_lifelines',
    icon: '🧰',
    name: 'كل الأدوات',
    how: 'استخدم وسائل المساعدة الثلاث التي اخترتها في مباراة واحدة',
  },
  { id: 'shutout', icon: '🛡️', name: 'شباك نظيفة', how: 'افز ونقاط خصمك صفر' },
];

export interface Record3 {
  w: number;
  l: number;
  d: number;
}

export interface Progress {
  v: 1;
  /** badge id -> time earned */
  badges: Record<string, number>;
  /** opponent name -> record */
  h2h: Record<string, Record3>;
  counters: { mapCorrect: number; buzzerWins: number; correct: number };
  /** matches already counted (room code + round), most recent last */
  counted: string[];
}

export const emptyProgress = (): Progress => ({
  v: 1,
  badges: {},
  h2h: {},
  counters: { mapCorrect: 0, buzzerWins: 0, correct: 0 },
  counted: [],
});

const KEY = 'maydan.progress';

export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null;
    if (p && p.v === 1)
      return { ...emptyProgress(), ...p, counters: { ...emptyProgress().counters, ...p.counters } };
  } catch {
    // unreadable: start fresh
  }
  return emptyProgress();
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // storage unavailable: progress lasts for this session only
  }
}

function award(p: Progress, ids: string[], now: number): { progress: Progress; earned: string[] } {
  const earned = ids.filter((id) => !(id in p.badges));
  if (!earned.length) return { progress: p, earned };
  const badges = { ...p.badges };
  for (const id of earned) badges[id] = now;
  return { progress: { ...p, badges }, earned };
}

/** Badges that can be earned during a match, checked after every tile. */
export function liveBadges(state: GameState, me: Seat): string[] {
  const log = state.log ?? [];
  const ids: string[] = [];
  if (longestStreak(state, me) >= 5) ids.push('streak5');
  if (log.some((t) => t.golden && t.scoredBy === me)) ids.push('golden');
  if (log.some((t) => t.steal && t.points === 800 && t.scoredBy === me)) ids.push('steal800');
  // all of the help options this player chose
  if (loadoutOf(state, me).every((k) => state.used[me][k])) ids.push('all_lifelines');
  return ids;
}

export function checkLive(p: Progress, state: GameState, me: Seat, now = Date.now()) {
  return award(p, liveBadges(state, me), now);
}

/**
 * At the end of an online match: update counters and the head-to-head record once per match,
 * and award end-of-match badges. `matchKey` identifies the match (room code and round).
 */
export function finishMatch(
  p: Progress,
  state: GameState,
  me: Seat,
  matchKey: string,
  now = Date.now(),
): { progress: Progress; earned: string[] } {
  if (state.phase !== 'ended' || p.counted.includes(matchKey)) return { progress: p, earned: [] };
  const log = state.log ?? [];
  const other: Seat = me === 0 ? 1 : 0;
  const res = outcome(state);
  const won = res.kind === 'win' && res.winner === me;
  const lost = res.kind === 'win' && res.winner === other;
  const cfg = configOf(state);

  const correct = log.flatMap((t) => t.attempts).filter((a) => a.seat === me && a.correct).length;
  const counters = {
    mapCorrect: p.counters.mapCorrect + log.filter((t) => t.map && t.scoredBy === me).length,
    buzzerWins: p.counters.buzzerWins + (won && cfg.mode === 'buzzer' ? 1 : 0),
    correct: p.counters.correct + correct,
  };
  const opponent = state.names[other] || '?';
  const prev = p.h2h[opponent] ?? { w: 0, l: 0, d: 0 };
  const h2h = {
    ...p.h2h,
    [opponent]: {
      w: prev.w + (won ? 1 : 0),
      l: prev.l + (lost ? 1 : 0),
      d: prev.d + (res.kind === 'draw' ? 1 : 0),
    },
  };
  const next: Progress = { ...p, counters, h2h, counted: [...p.counted, matchKey].slice(-100) };

  const usedAny = LIFELINE_KINDS.some((k) => state.used[me][k]);
  const ids = ['first_match', ...liveBadges(state, me)];
  if (won) ids.push('first_win');
  if (won && !usedAny) ids.push('no_lifeline_win');
  if (counters.mapCorrect >= 10) ids.push('maps10');
  if (counters.buzzerWins >= 5) ids.push('buzzer5');
  if (won && cfg.perPlayer === 4) ids.push('long_win');
  if (counters.correct >= 100) ids.push('correct100');
  if (won && state.scores[other] === 0) ids.push('shutout');
  return award(next, ids, now);
}
