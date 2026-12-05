import type { Seat } from '../game';
import type { CatId } from './rules';

export type Answers = Partial<Record<CatId, string>>;

/** The app's check of one answer once writing ends. */
export type Check = 'ok' | 'empty' | 'letter' | 'ask';

/** The other player's decision on an answer; 'auto' = accepted without a person deciding. */
export type Judgement = 'yes' | 'no' | 'auto';

/** How one answer scored. */
export type Final = 'unique' | 'same' | 'empty' | 'letter' | 'rejected';

export interface WordsRoundResult {
  letter: string;
  answers: [Answers, Answers];
  final: [Partial<Record<CatId, Final>>, Partial<Record<CatId, Final>>];
  points: [Partial<Record<CatId, number>>, Partial<Record<CatId, number>>];
  stopBy: Seat | null;
  /** Answers where the other player's decision differed from the app's check. */
  overruled: [Partial<Record<CatId, true>>, Partial<Record<CatId, true>>];
  /** The «ستوب!» bonus each player got. */
  bonus: [number, number];
  scores: [number, number];
  /** Unknown words a player accepted: candidates for the learned-words list. */
  learned: { cat: CatId; word: string }[];
}

export type WordsEvent =
  | { kind: 'letter'; letter: string }
  | { kind: 'stop'; seat: Seat }
  | { kind: 'review' }
  | { kind: 'judge'; seat: Seat; cat: CatId; ok: boolean }
  | { kind: 'roundEnd'; result: WordsRoundResult };

export type WordsPhase = 'lobby' | 'playing' | 'roundEnd' | 'ended';
export type WordsStage = 'write' | 'review';

/** The full match, held only by the device that runs it. */
export interface WordsState {
  game: 'words';
  phase: WordsPhase;
  stage: WordsStage;
  names: [string, string];
  round: number;
  /** Letters in the match. */
  rounds: number;
  cats: CatId[];
  letter: string;
  used: string[];
  deadline: number;
  answers: [Answers, Answers];
  stopBy: Seat | null;
  /** Set when writing ends. */
  checks: [Partial<Record<CatId, Check>>, Partial<Record<CatId, Check>>];
  /** judged[s][cat]: the other player's decision on seat s's answer (none: the app's check stands). */
  judged: [Partial<Record<CatId, Judgement>>, Partial<Record<CatId, Judgement>>];
  /** Finished reviewing the other player's answers («تم»). */
  done: [boolean, boolean];
  totals: [number, number];
  results: WordsRoundResult[];
  rematch: [boolean, boolean];
  event: WordsEvent | null;
  seq: number;
}

export type WordsIntent =
  | { type: 'write'; answers: Answers }
  | { type: 'stop'; answers: Answers }
  | { type: 'judge'; cat: CatId; ok: boolean; auto?: boolean }
  | { type: 'done' }
  | { type: 'rematch' };

export type WordsRejectReason = 'phase' | 'stage' | 'not_ready' | 'cannot_judge';
