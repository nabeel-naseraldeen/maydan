import type { Seat } from '../game';
import { resolveWord, sameWord, startsWithLetter } from './dict';
import { WORDS_LETTERS, WORDS_RULES, isCat, wordsCats, wordsRounds, type CatId } from './rules';
import type {
  Answers,
  Check,
  Final,
  Judgement,
  WordsEvent,
  WordsIntent,
  WordsRejectReason,
  WordsRoundResult,
  WordsState,
} from './state';

export type WordsStep = { ok: true; state: WordsState } | { ok: false; reason: WordsRejectReason };

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const ok = (state: WordsState): WordsStep => ({ ok: true, state });
const no = (reason: WordsRejectReason): WordsStep => ({ ok: false, reason });
const withEvent = (s: WordsState, event: WordsEvent): WordsState => ({
  ...s,
  event,
  seq: s.seq + 1,
});
const setSeat = <T>(pair: [T, T], seat: Seat, v: T): [T, T] =>
  seat === 0 ? [v, pair[1]] : [pair[0], v];

export function newWordsLobby(
  names: [string, string] = ['', ''],
  rounds = 5,
  cats: unknown = null,
): WordsState {
  return {
    game: 'words',
    phase: 'lobby',
    stage: 'write',
    names,
    round: 0,
    rounds: wordsRounds(rounds),
    cats: wordsCats(cats),
    letter: '',
    used: [],
    deadline: 0,
    answers: [{}, {}],
    stopBy: null,
    checks: [{}, {}],
    judged: [{}, {}],
    done: [false, false],
    totals: [0, 0],
    results: [],
    rematch: [false, false],
    event: null,
    seq: 0,
  };
}

/** Only this match's categories, as trimmed text of bounded length. */
export function cleanAnswers(cats: CatId[], raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const c of cats) {
    const v = (raw as Record<string, unknown>)[c];
    if (typeof v === 'string') {
      const t = v.replace(/\s+/g, ' ').trim().slice(0, WORDS_RULES.maxLength);
      if (t) out[c] = t;
    }
  }
  return out;
}

/** Every category filled with a word on the round's letter. */
export const readyToStop = (cats: CatId[], letter: string, a: Answers): boolean =>
  cats.every((c) => !!a[c] && startsWithLetter(a[c]!, letter));

/**
 * The next letter: one not dealt recently. `used` runs across matches, so every
 * letter comes up once before any letter comes again.
 */
export function dealWordsRound(s: WordsState, random: () => number, now: number): WordsState {
  let used = s.used;
  let pool: string[] = WORDS_LETTERS.filter((l) => !used.includes(l));
  if (!pool.length) {
    // the whole alphabet came up: start again, but not with the letter just played
    used = [];
    pool = WORDS_LETTERS.filter((l) => l !== s.used[s.used.length - 1]);
  }
  const letter = pool[Math.floor(random() * pool.length)];
  return withEvent(
    {
      ...s,
      phase: 'playing',
      stage: 'write',
      round: s.round + 1,
      letter,
      used: [...used, letter],
      deadline: now + WORDS_RULES.writeMs,
      answers: [{}, {}],
      stopBy: null,
      checks: [{}, {}],
      judged: [{}, {}],
      done: [false, false],
      rematch: [false, false],
    },
    { kind: 'letter', letter },
  );
}

/**
 * A new match keeps the letters dealt recently (so they do not come straight back),
 * but forgets the oldest ones when needed so this match never repeats a letter.
 */
export function startWordsMatch(s: WordsState, random: () => number, now: number): WordsState {
  const letters: readonly string[] = WORDS_LETTERS;
  const keep = letters.length - s.rounds;
  const used = s.used.filter((l) => letters.includes(l)).slice(-keep);
  return dealWordsRound({ ...s, round: 0, used, totals: [0, 0], results: [] }, random, now);
}

export function checkAnswer(cat: CatId, letter: string, answer: string | undefined): Check {
  if (!answer) return 'empty';
  if (!startsWithLetter(answer, letter)) return 'letter';
  return resolveWord(cat, answer) !== null ? 'ok' : 'ask';
}

/** What the app's check suggests for an answer: accept known and unknown words, reject a wrong letter. */
export const suggested = (check: Check | undefined): boolean | null =>
  !check || check === 'empty' ? null : check !== 'letter';

/** Does the other player have anything for `seat` to review? */
const nothingToReview = (s: WordsState, seat: Seat): boolean => {
  const o = other(seat);
  return s.cats.every((c) => s.checks[o][c] === 'empty');
};

/**
 * Writing is over: the app checks every answer, then each player reviews all
 * of the other's answers, with the app's check shown beside each one.
 */
export function enterReview(s: WordsState, now: number): WordsState {
  const checks: WordsState['checks'] = [{}, {}];
  for (const seat of [0, 1] as Seat[])
    for (const c of s.cats) checks[seat][c] = checkAnswer(c, s.letter, s.answers[seat][c]);
  let st: WordsState = {
    ...s,
    stage: 'review',
    checks,
    judged: [{}, {}],
    deadline: now + WORDS_RULES.reviewMs,
  };
  st = { ...st, done: [nothingToReview(st, 0), nothingToReview(st, 1)] };
  if (st.done[0] && st.done[1]) return scoreRound(st, now);
  return withEvent(st, { kind: 'review' });
}

/** The player's decision counts; where they did not decide, the app's check does. */
function finalOf(s: WordsState, seat: Seat, c: CatId): Final {
  const check = s.checks[seat][c];
  if (!check || check === 'empty') return 'empty';
  const j = s.judged[seat][c];
  if (j === 'no') return check === 'letter' ? 'letter' : 'rejected';
  if (j === 'yes' || j === 'auto') return 'unique';
  return check === 'letter' ? 'letter' : 'unique';
}

/** Score the round: 10 for a unique answer, 5 when both wrote the same, and the «ستوب!» bonus. */
export function scoreRound(s: WordsState, now: number): WordsState {
  const judged: WordsState['judged'] = [{ ...s.judged[0] }, { ...s.judged[1] }];
  // unknown words nobody decided on are accepted
  for (const seat of [0, 1] as Seat[])
    for (const c of s.cats)
      if (s.checks[seat][c] === 'ask' && !judged[seat][c]) judged[seat][c] = 'auto';
  // where the player's decision differs from the app's check
  const overruled: WordsRoundResult['overruled'] = [{}, {}];
  for (const seat of [0, 1] as Seat[])
    for (const c of s.cats) {
      const j = judged[seat][c];
      const app = suggested(s.checks[seat][c]);
      if ((j === 'yes' || j === 'no') && app !== null && app !== (j === 'yes'))
        overruled[seat][c] = true;
    }
  const st = { ...s, judged };
  const final: WordsRoundResult['final'] = [{}, {}];
  const points: WordsRoundResult['points'] = [{}, {}];
  for (const seat of [0, 1] as Seat[])
    for (const c of s.cats) final[seat][c] = finalOf(st, seat, c);
  for (const c of s.cats) {
    const a = s.answers[0][c] ?? '';
    const b = s.answers[1][c] ?? '';
    if (final[0][c] === 'unique' && final[1][c] === 'unique' && sameWord(c, a, b)) {
      final[0][c] = 'same';
      final[1][c] = 'same';
    }
    for (const seat of [0, 1] as Seat[]) {
      const f = final[seat][c];
      points[seat][c] = f === 'unique' ? WORDS_RULES.unique : f === 'same' ? WORDS_RULES.same : 0;
    }
  }
  const bonus: [number, number] = [0, 0];
  if (s.stopBy !== null && s.cats.every((c) => (points[s.stopBy!][c] ?? 0) > 0))
    bonus[s.stopBy] = WORDS_RULES.stopBonus;
  const sum = (seat: Seat) => s.cats.reduce((n, c) => n + (points[seat][c] ?? 0), 0) + bonus[seat];
  const scores: [number, number] = [sum(0), sum(1)];
  const learned: WordsRoundResult['learned'] = [];
  for (const seat of [0, 1] as Seat[])
    for (const c of s.cats)
      if (judged[seat][c] === 'yes' && s.checks[seat][c] === 'ask')
        learned.push({ cat: c, word: s.answers[seat][c]! });
  const result: WordsRoundResult = {
    letter: s.letter,
    answers: s.answers,
    final,
    points,
    stopBy: s.stopBy,
    overruled,
    bonus,
    scores,
    learned,
  };
  const totals: [number, number] = [s.totals[0] + scores[0], s.totals[1] + scores[1]];
  const done = s.round >= s.rounds;
  return withEvent(
    {
      ...st,
      phase: done ? 'ended' : 'roundEnd',
      totals,
      results: [...s.results, result],
      deadline: done ? 0 : now + WORDS_RULES.roundEndMs,
      rematch: [false, false],
    },
    { kind: 'roundEnd', result },
  );
}

export function applyWordsIntent(
  s: WordsState,
  seat: Seat,
  intent: WordsIntent,
  random: () => number,
  now: number,
): WordsStep {
  if (intent?.type === 'rematch') {
    if (s.phase !== 'ended') return no('phase');
    const rematch = setSeat(s.rematch, seat, true);
    if (rematch[0] && rematch[1]) return ok(startWordsMatch(s, random, now));
    return ok({ ...s, rematch });
  }
  if (s.phase !== 'playing') return no('phase');
  switch (intent?.type) {
    case 'write':
    case 'stop': {
      if (s.stage !== 'write') return no('stage');
      const answers = cleanAnswers(s.cats, intent.answers);
      let st: WordsState = { ...s, answers: setSeat(s.answers, seat, answers) };
      if (intent.type === 'write') return ok(st);
      if (!readyToStop(s.cats, s.letter, answers)) return no('not_ready');
      if (s.stopBy !== null) return ok(st);
      st = { ...st, stopBy: seat, deadline: Math.min(s.deadline, now + WORDS_RULES.stopGraceMs) };
      return ok(withEvent(st, { kind: 'stop', seat }));
    }
    case 'judge': {
      if (s.stage !== 'review') return no('stage');
      const o = other(seat);
      const c = intent.cat;
      // any non-empty answer of the other player, and it may be changed until «تم»
      if (!isCat(c) || !s.cats.includes(c) || s.done[seat]) return no('cannot_judge');
      const check = s.checks[o][c];
      if (!check || check === 'empty') return no('cannot_judge');
      const j: Judgement = intent.ok ? (intent.auto ? 'auto' : 'yes') : 'no';
      const judged = setSeat(s.judged, o, { ...s.judged[o], [c]: j });
      return ok(withEvent({ ...s, judged }, { kind: 'judge', seat, cat: c, ok: !!intent.ok }));
    }
    case 'done': {
      if (s.stage !== 'review') return no('stage');
      const st = { ...s, done: setSeat(s.done, seat, true) };
      return ok(st.done[0] && st.done[1] ? scoreRound(st, now) : st);
    }
    default:
      return no('phase');
  }
}

/** Time ran out: writing ends (review), or undecided words are accepted. */
export function timeoutWords(s: WordsState, _random: () => number, now: number): WordsState {
  if (s.phase !== 'playing') return s;
  return s.stage === 'write' ? enterReview(s, now) : scoreRound(s, now);
}

export const wordsMatchWinner = (s: { totals: [number, number] }): Seat | 'draw' =>
  s.totals[0] === s.totals[1] ? 'draw' : s.totals[0] > s.totals[1] ? 0 : 1;
