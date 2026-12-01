/** Seat 0 is the room creator (host), seat 1 the guest. */
export type Seat = 0 | 1;

export type Points = 200 | 400 | 600;
export const TIERS: readonly Points[] = [200, 400, 600];

export const ANSWER_MS = 30_000;
export const CUT_ANSWER_MS = 15_000;
export const STEAL_MS = 15_000;
export const CATEGORIES_PER_PLAYER = 3;

/** A question as it is placed on a board (options already in display order). */
export interface Question {
  id: string;
  category: string;
  points: Points;
  question: string;
  options: [string, string, string, string];
  /** Index (0-3) of the correct option within `options`. */
  answer: number;
  /** ISO 3166-1 numeric id of a country to highlight on a map, for map questions. */
  map?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export interface Tile {
  points: Points;
  question: Question;
  closed: boolean;
  /** Who scored this tile once closed (null = nobody). */
  wonBy: Seat | null;
}

export interface Column {
  categoryId: string;
  tiles: [Tile, Tile, Tile];
}

export interface Lifelines {
  removeTwo: boolean;
  double: boolean;
  timeCut: boolean;
}
export type LifelineKind = keyof Lifelines;

export interface ActiveTile {
  col: number;
  row: number;
  stage: 'answer' | 'steal';
  /** Seat allowed to answer in the current stage. */
  answerer: Seat;
  /** Host-clock epoch ms after which the current stage times out. */
  deadline: number;
  /** Time limit of the current stage in ms (for the countdown bar). */
  limit: number;
  /** Options hidden from the answerer in the current stage. */
  hidden: number[];
  /** Option chosen wrongly in the answer stage (null after a timeout). */
  wrongPick: number | null;
  /** Double points declared for this tile. */
  double: boolean;
}

export interface Reveal {
  col: number;
  row: number;
  correct: number;
  /** Seat that scored, or null. */
  scoredBy: Seat | null;
  gained: number;
  /** Picks made: by the turn player and, if any, the stealer. */
  picks: { seat: Seat; option: number | null }[];
}

export type Phase = 'categories' | 'building' | 'board' | 'question' | 'reveal' | 'ended';

export interface GameState {
  phase: Phase;
  names: [string, string];
  /** Categories offered for selection (ids). */
  available: string[];
  /** Picked category ids in pick order; even indexes by seat 0, odd by seat 1. */
  picks: string[];
  columns: Column[];
  scores: [number, number];
  turn: Seat;
  /** true = already used. */
  used: [Lifelines, Lifelines];
  /** Turn player declared double points for the tile they will open next. */
  doublePending: boolean;
  /** Seat whose next own tile gets the shortened time limit. */
  timeCutOn: Seat | null;
  active: ActiveTile | null;
  reveal: Reveal | null;
  /** Number of matches started in this room (bumps on rematch). */
  round: number;
}

export type Action =
  | { type: 'pickCategory'; seat: Seat; categoryId: string }
  | { type: 'setBoard'; columns: Column[] }
  | { type: 'openTile'; seat: Seat; col: number; row: number; now: number }
  | { type: 'answer'; seat: Seat; option: number; now: number }
  | { type: 'timeout'; now: number }
  | { type: 'useLifeline'; seat: Seat; kind: LifelineKind; now: number }
  | { type: 'continue' }
  | { type: 'rematch' }
  | { type: 'setName'; seat: Seat; name: string };
