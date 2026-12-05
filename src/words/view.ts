import type { Seat } from '../game';
import type { CatId } from './rules';
import type {
  Answers,
  WordsEvent,
  WordsPhase,
  WordsRoundResult,
  WordsStage,
  WordsState,
} from './state';

/**
 * What one seat may see. While writing, the other player's answers stay
 * hidden (only how many boxes they filled); they show once writing ends.
 */
export interface WordsView {
  game: 'words';
  seat: Seat;
  phase: WordsPhase;
  stage: WordsStage;
  names: [string, string];
  round: number;
  rounds: number;
  cats: CatId[];
  letter: string;
  deadline: number;
  answers: [Answers, Answers];
  /** How many boxes each player has filled. */
  filled: [number, number];
  stopBy: Seat | null;
  checks: WordsState['checks'];
  judged: WordsState['judged'];
  done: [boolean, boolean];
  totals: [number, number];
  results: WordsRoundResult[];
  rematch: [boolean, boolean];
  event: WordsEvent | null;
  seq: number;
}

export function wordsViewFor(s: WordsState, seat: Seat): WordsView {
  const writing = s.phase === 'playing' && s.stage === 'write';
  const count = (a: Answers) => s.cats.filter((c) => !!a[c]).length;
  const answers: [Answers, Answers] = writing
    ? seat === 0
      ? [s.answers[0], {}]
      : [{}, s.answers[1]]
    : s.answers;
  return {
    game: 'words',
    seat,
    phase: s.phase,
    stage: s.stage,
    names: s.names,
    round: s.round,
    rounds: s.rounds,
    cats: s.cats,
    letter: s.letter,
    deadline: s.deadline,
    answers,
    filled: [count(s.answers[0]), count(s.answers[1])],
    stopBy: s.stopBy,
    checks: s.checks,
    judged: s.judged,
    done: s.done,
    totals: s.totals,
    results: s.results,
    rematch: s.rematch,
    event: s.event,
    seq: s.seq,
  };
}
