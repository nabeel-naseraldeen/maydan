/** Seat 0 is the room creator (host), seat 1 the guest. */
export type Seat = 0 | 1;

export type Points = 200 | 400 | 600 | 800;
/** All point levels, easiest first. A match uses the first `config.tiers` of them. */
export const ALL_TIERS: readonly Points[] = [200, 400, 600, 800];
/** Levels of a standard match (200-600). */
export const TIERS: readonly Points[] = [200, 400, 600];

export const ANSWER_MS = 30_000;
export const CUT_ANSWER_MS = 15_000;
export const STEAL_MS = 15_000;
/** Default number of categories each player picks. */
export const CATEGORIES_PER_PLAYER = 3;

export type GameMode = 'classic' | 'buzzer';

export interface GameConfig {
  /** Categories each player picks: 2 (short), 3 (normal) or 4 (long). */
  perPlayer: 2 | 3 | 4;
  /** Number of levels: 3 (200-600) or 4 (200-800). */
  tiers: 3 | 4;
  mode: GameMode;
  /** Each player chooses their own 3 help options before category selection. */
  chooseLifelines?: boolean;
}

export const DEFAULT_CONFIG: GameConfig = { perPlayer: 3, tiers: 3, mode: 'classic' };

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
  /** ISO 3166-1 alpha-2 code of a flag to show, for flag questions. */
  flag?: string;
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
  /** Hidden bonus tile worth double; shown once opened. */
  golden?: boolean;
}

export interface Column {
  categoryId: string;
  /** One tile per level in use, easiest first. */
  tiles: Tile[];
}

export interface Lifelines {
  removeTwo: boolean;
  double: boolean;
  timeCut: boolean;
  swap: boolean;
  extraTime: boolean;
  blockSteal: boolean;
  twoAnswers: boolean;
  freeze: boolean;
  stealTurn: boolean;
}
export type LifelineKind = keyof Lifelines;

/** All help options, in display order. */
export const LIFELINE_KINDS: readonly LifelineKind[] = [
  'removeTwo',
  'double',
  'timeCut',
  'swap',
  'extraTime',
  'blockSteal',
  'twoAnswers',
  'freeze',
  'stealTurn',
];
/** The three help options every player had before loadouts existed. */
export const CLASSIC_LOADOUT: readonly LifelineKind[] = ['removeTwo', 'double', 'timeCut'];
export const LOADOUT_SIZE = 3;
export const EXTRA_TIME_MS = 15_000;

/** One answer given on a tile. `option` is null for a timeout. */
export interface Attempt {
  seat: Seat;
  option: number | null;
  correct: boolean;
  /** Time taken from the start of this answering stage, in ms (host clock). */
  ms: number;
}

/** What happened on a tile once it closed (the match log). */
export interface TileRecord {
  col: number;
  row: number;
  category: string;
  points: Points;
  golden: boolean;
  scoredBy: Seat | null;
  /** Points gained by the scorer. */
  gained: number;
  /** The tile was won by the opponent of the player who chose it, after a wrong answer (classic). */
  steal: boolean;
  /** The question had a map (for map badges). */
  map: boolean;
  attempts: Attempt[];
}

export interface ActiveTile {
  col: number;
  row: number;
  /** answer/steal: classic mode. buzz: buzzer mode, either unlocked player may answer. */
  stage: 'answer' | 'steal' | 'buzz';
  /** Seat allowed to answer in the current stage (null during a buzz). */
  answerer: Seat | null;
  /** Buzzer mode: seats that answered wrongly and may not answer again. */
  locked: Seat[];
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
  /** Answers given so far on this tile, in order. */
  attempts: Attempt[];
  /** Host-clock time the current answering stage started. */
  stageStart?: number;
  /** Block-the-steal is active: a wrong answer or timeout closes the tile with no steal. */
  blockSteal?: boolean;
  /** Two-answers is active: the next answer must name two options. */
  twoAnswers?: boolean;
}

export interface Reveal {
  col: number;
  row: number;
  correct: number;
  /** Seat that scored, or null. */
  scoredBy: Seat | null;
  gained: number;
  /** The tile was the golden tile. */
  golden: boolean;
  /** Answers given on the tile, in order. */
  picks: Attempt[];
}

export type Phase =
  'loadout' | 'categories' | 'building' | 'board' | 'question' | 'reveal' | 'ended';

export interface GameState {
  phase: Phase;
  /** Match settings; missing in rooms saved by older versions (treated as DEFAULT_CONFIG). */
  config?: GameConfig;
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
  /** Chosen help options per seat (null = not chosen yet); missing means the classic three. */
  loadout?: [LifelineKind[] | null, LifelineKind[] | null];
  /** Seat that cannot use help options until its next tile closes. */
  frozen?: Seat | null;
  /** Every closed tile in order; missing in rooms saved by older versions. */
  log?: TileRecord[];
  /** Number of matches started in this room (bumps on rematch). */
  round: number;
}

export type Action =
  | { type: 'pickCategory'; seat: Seat; categoryId: string }
  | { type: 'setBoard'; columns: Column[] }
  | { type: 'openTile'; seat: Seat; col: number; row: number; now: number }
  | { type: 'chooseLifelines'; seat: Seat; kinds: LifelineKind[] }
  /** `option2`: second option, when the two-answers help option is active. */
  | { type: 'answer'; seat: Seat; option: number; option2?: number; now: number }
  | { type: 'timeout'; now: number }
  /** `replacement`: the new question for swap, chosen by the host. */
  | { type: 'useLifeline'; seat: Seat; kind: LifelineKind; now: number; replacement?: Question }
  | { type: 'continue' }
  | { type: 'rematch' }
  | { type: 'setName'; seat: Seat; name: string };
