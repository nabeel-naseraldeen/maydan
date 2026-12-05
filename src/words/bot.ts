import type { Seat } from '../game';
import { wordsFor } from './dict';
import { WORDS_RULES, type CatId } from './rules';
import type { Answers, WordsIntent, WordsState } from './state';

/** How often the computer cannot think of a word for a category. */
export const BOT_MISS_RATE = 0.15;
/** How often it accepts the other player's unknown word (known words it accepts, a wrong letter it rejects). */
export const BOT_ACCEPT_RATE = 0.8;

export interface WordsBotPlan {
  key: string;
  /** Each category's answer (null: it gives up on it) and when it writes it. */
  items: { cat: CatId; word: string | null; at: number }[];
  /** When it calls «ستوب!», or null when it left a box empty. */
  stopAt: number | null;
}

/** The computer's answers for this letter, spread over the first minute. */
export function planWordsBot(s: WordsState, random: () => number): WordsBotPlan {
  const start = s.deadline - WORDS_RULES.writeMs;
  const items = s.cats.map((cat) => {
    const words = wordsFor(cat, s.letter);
    const word =
      words.length && random() >= BOT_MISS_RATE ? words[Math.floor(random() * words.length)] : null;
    return { cat, word, at: start + 8_000 + random() * 52_000 };
  });
  const last = Math.max(...items.map((i) => i.at));
  const stopAt = items.every((i) => i.word) ? last + 1_500 + random() * 2_500 : null;
  return { key: `${s.round}:${s.letter}`, items, stopAt };
}

/** The answers due by `now`. */
export function dueAnswers(plan: WordsBotPlan, now: number): Answers {
  const a: Answers = {};
  for (const i of plan.items) if (i.word && i.at <= now) a[i.cat] = i.word;
  return a;
}

/** The computer's next move in seat `seat`, or null when it has nothing to do yet. */
export function wordsBotStep(
  s: WordsState,
  seat: Seat,
  plan: WordsBotPlan,
  now: number,
  random: () => number,
): WordsIntent | null {
  if (s.phase !== 'playing') return null;
  if (s.stage === 'write') {
    const due = dueAnswers(plan, now);
    const mine = s.answers[seat];
    if (plan.stopAt !== null && now >= plan.stopAt && s.stopBy === null)
      return { type: 'stop', answers: due };
    const changed = s.cats.some((c) => (due[c] ?? '') !== (mine[c] ?? ''));
    return changed ? { type: 'write', answers: due } : null;
  }
  const o: Seat = seat === 0 ? 1 : 0;
  const ask = s.cats.find((c) => s.checks[o][c] === 'ask' && !s.judged[o][c]);
  if (ask) return { type: 'judge', cat: ask, ok: random() < BOT_ACCEPT_RATE, auto: true };
  return s.done[seat] ? null : { type: 'done' };
}

/** When the computer next has something to write (null: nothing more planned). */
export function wordsBotNextAt(s: WordsState, plan: WordsBotPlan, now: number): number | null {
  if (s.phase !== 'playing' || s.stage !== 'write') return null;
  const times = [...plan.items.filter((i) => i.word).map((i) => i.at), plan.stopAt ?? Infinity];
  const next = Math.min(...times.filter((t) => t > now));
  return Number.isFinite(next) ? next : null;
}
