import {
  ALL_TIERS,
  ANSWER_MS,
  CUT_ANSWER_MS,
  DEFAULT_CONFIG,
  STEAL_MS,
  type Action,
  type ActiveTile,
  type Column,
  type GameConfig,
  type GameState,
  type Lifelines,
  type Points,
  type Seat,
} from './types';

const freshLifelines = (): Lifelines => ({ removeTwo: false, double: false, timeCut: false });

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

/** Match settings of a state (older saved rooms have none). */
export const configOf = (state: GameState): GameConfig => state.config ?? DEFAULT_CONFIG;

/** Point levels used by a match, easiest first. */
export const tiersOf = (config: GameConfig): Points[] => ALL_TIERS.slice(0, config.tiers);

export function createGame(
  available: string[],
  names: [string, string] = ['', ''],
  config: GameConfig = DEFAULT_CONFIG,
): GameState {
  return {
    phase: 'categories',
    config: { ...config },
    names,
    available: [...available],
    picks: [],
    columns: [],
    scores: [0, 0],
    turn: 0,
    used: [freshLifelines(), freshLifelines()],
    doublePending: false,
    timeCutOn: null,
    active: null,
    reveal: null,
    round: 1,
    log: [],
  };
}

/** Seat whose turn it is to pick a category (picks alternate, room creator first). */
export const pickingSeat = (state: GameState): Seat => (state.picks.length % 2 === 0 ? 0 : 1);

/** Total category picks in a match. */
export const totalPicks = (state?: GameState) =>
  (state ? configOf(state) : DEFAULT_CONFIG).perPlayer * 2;

/** Which lifelines `seat` may use right now. */
export function canUseLifeline(state: GameState, seat: Seat): Lifelines {
  const used = state.used[seat];
  const buzzer = configOf(state).mode === 'buzzer';
  const onTurn = state.turn === seat;
  const inBoard = state.phase === 'board' && onTurn;
  const answering =
    state.phase === 'question' &&
    state.active?.stage === 'answer' &&
    state.active.answerer === seat;
  return {
    removeTwo: !buzzer && !used.removeTwo && answering,
    double: !used.double && inBoard && !state.doublePending,
    timeCut: !buzzer && !used.timeCut && (inBoard || answering),
  };
}

/** Small deterministic hash so lifeline effects are reproducible from the action alone. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function validColumns(state: GameState, columns: Column[]): boolean {
  if (columns.length !== state.picks.length) return false;
  const tiers = tiersOf(configOf(state));
  const golden = columns.flatMap((c) => c.tiles).filter((t) => t.golden).length;
  return (
    golden <= 1 &&
    columns.every(
      (c, i) =>
        c.categoryId === state.picks[i] &&
        c.tiles.length === tiers.length &&
        c.tiles.every((t, r) => t.points === tiers[r] && !t.closed),
    )
  );
}

/** Points earned on the active tile by `seat`. */
function pointsFor(state: GameState, a: ActiveTile, seat: Seat): number {
  const tile = state.columns[a.col].tiles[a.row];
  const base = tile.points * (tile.golden ? 2 : 1);
  return base * (a.double && seat === state.turn ? 2 : 1);
}

/** Close the active tile and move to the reveal phase. */
function resolve(
  state: GameState,
  scoredBy: Seat | null,
  attempts: ActiveTile['attempts'],
): GameState {
  const a = state.active!;
  const tile = state.columns[a.col].tiles[a.row];
  const gained = scoredBy === null ? 0 : pointsFor(state, a, scoredBy);
  const scores: [number, number] = [...state.scores];
  if (scoredBy !== null) scores[scoredBy] += gained;

  const columns = state.columns.map((c, ci) =>
    ci !== a.col
      ? c
      : {
          ...c,
          tiles: c.tiles.map((t, ri) =>
            ri === a.row ? { ...t, closed: true, wonBy: scoredBy } : t,
          ),
        },
  );

  return {
    ...state,
    phase: 'reveal',
    columns,
    scores,
    active: null,
    doublePending: false,
    turn: other(state.turn),
    reveal: {
      col: a.col,
      row: a.row,
      correct: tile.question.answer,
      scoredBy,
      gained,
      golden: !!tile.golden,
      picks: attempts,
    },
    log: [
      ...(state.log ?? []),
      {
        col: a.col,
        row: a.row,
        category: state.columns[a.col].categoryId,
        points: tile.points,
        golden: !!tile.golden,
        scoredBy,
        gained,
        steal: a.stage === 'steal' && scoredBy !== null,
        map: !!tile.question.map,
        attempts,
      },
    ],
  };
}

/** Time taken in the current stage, never more than its limit. */
const elapsed = (a: ActiveTile, now: number) =>
  Math.max(0, Math.min(a.limit, now - (a.stageStart ?? a.deadline - a.limit)));

/** Wrong answer or timeout by the turn player in classic mode: hand the tile to the opponent. */
function startSteal(state: GameState, wrongPick: number | null, now: number): GameState {
  const a = state.active!;
  return {
    ...state,
    active: {
      ...a,
      stage: 'steal',
      answerer: other(state.turn),
      deadline: now + STEAL_MS,
      limit: STEAL_MS,
      stageStart: now,
      hidden: wrongPick === null ? [] : [wrongPick],
      wrongPick,
      attempts: [
        ...a.attempts,
        { seat: state.turn, option: wrongPick, correct: false, ms: elapsed(a, now) },
      ],
    },
  };
}

/** A wrong answer (or a late one, `option` null) from `seat` on the active tile. */
function wrong(state: GameState, seat: Seat, option: number | null, now: number): GameState {
  const a = state.active!;
  if (a.stage === 'answer') return startSteal(state, option, now);
  const attempts = [...a.attempts, { seat, option, correct: false, ms: elapsed(a, now) }];
  if (a.stage === 'steal') return resolve(state, null, attempts);
  // buzz: lock this player out; the tile ends when both are locked out
  const locked = [...a.locked, seat];
  if (locked.length === 2) return resolve(state, null, attempts);
  return { ...state, active: { ...a, locked, attempts } };
}

function mayAnswer(a: ActiveTile, seat: Seat): boolean {
  return a.stage === 'buzz' ? !a.locked.includes(seat) : a.answerer === seat;
}

/**
 * Pure rules of a match: (state, action) -> state.
 * Invalid actions return the same state object unchanged.
 */
export function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'setName': {
      const names: [string, string] = [...state.names];
      names[action.seat] = action.name.trim().slice(0, 20);
      return { ...state, names };
    }

    case 'pickCategory': {
      if (state.phase !== 'categories') return state;
      if (action.seat !== pickingSeat(state)) return state;
      if (!state.available.includes(action.categoryId)) return state;
      if (state.picks.includes(action.categoryId)) return state;
      const picks = [...state.picks, action.categoryId];
      return {
        ...state,
        picks,
        phase: picks.length === totalPicks(state) ? 'building' : 'categories',
      };
    }

    case 'setBoard': {
      if (state.phase !== 'building' || !validColumns(state, action.columns)) return state;
      return { ...state, columns: action.columns, phase: 'board', turn: 0 };
    }

    case 'openTile': {
      if (state.phase !== 'board' || action.seat !== state.turn) return state;
      const tile = state.columns[action.col]?.tiles[action.row];
      if (!tile || tile.closed) return state;
      const buzzer = configOf(state).mode === 'buzzer';
      const cut = !buzzer && state.timeCutOn === action.seat;
      const limit = cut ? CUT_ANSWER_MS : ANSWER_MS;
      return {
        ...state,
        phase: 'question',
        timeCutOn: cut ? null : state.timeCutOn,
        doublePending: false,
        reveal: null,
        active: {
          col: action.col,
          row: action.row,
          stage: buzzer ? 'buzz' : 'answer',
          answerer: buzzer ? null : action.seat,
          locked: [],
          deadline: action.now + limit,
          limit,
          stageStart: action.now,
          hidden: [],
          wrongPick: null,
          double: state.doublePending,
          attempts: [],
        },
      };
    }

    case 'answer': {
      const a = state.active;
      if (state.phase !== 'question' || !a || !mayAnswer(a, action.seat)) return state;
      if (action.option < 0 || action.option > 3) return state;
      if (a.stage !== 'buzz' && a.hidden.includes(action.option)) return state;
      if (action.now > a.deadline) return wrong(state, action.seat, null, action.now);
      const correct = state.columns[a.col].tiles[a.row].question.answer;
      if (action.option === correct) {
        return resolve(state, action.seat, [
          ...a.attempts,
          { seat: action.seat, option: action.option, correct: true, ms: elapsed(a, action.now) },
        ]);
      }
      return wrong(state, action.seat, action.option, action.now);
    }

    case 'timeout': {
      const a = state.active;
      if (state.phase !== 'question' || !a || action.now < a.deadline) return state;
      if (a.stage === 'buzz') return resolve(state, null, a.attempts);
      return wrong(state, a.answerer!, null, action.now);
    }

    case 'useLifeline': {
      if (!canUseLifeline(state, action.seat)[action.kind]) return state;
      const used: GameState['used'] = [{ ...state.used[0] }, { ...state.used[1] }];
      used[action.seat][action.kind] = true;
      if (action.kind === 'double') return { ...state, used, doublePending: true };
      if (action.kind === 'timeCut') return { ...state, used, timeCutOn: other(action.seat) };
      // removeTwo: hide two wrong options, keeping one wrong option chosen deterministically.
      const a = state.active!;
      const q = state.columns[a.col].tiles[a.row].question;
      const wrongOptions = [0, 1, 2, 3].filter((i) => i !== q.answer);
      const keep = wrongOptions[hash(`${q.id}:${action.now}`) % wrongOptions.length];
      return {
        ...state,
        used,
        active: { ...a, hidden: wrongOptions.filter((i) => i !== keep) },
      };
    }

    case 'continue': {
      if (state.phase !== 'reveal') return state;
      const allClosed = state.columns.every((c) => c.tiles.every((t) => t.closed));
      return {
        ...state,
        phase: allClosed ? 'ended' : 'board',
        reveal: allClosed ? state.reveal : null,
      };
    }

    case 'rematch': {
      if (state.phase !== 'ended') return state;
      return {
        ...createGame(state.available, state.names, configOf(state)),
        round: state.round + 1,
      };
    }
  }
}

export type Outcome = { kind: 'win'; winner: Seat } | { kind: 'draw' };

export function outcome(state: GameState): Outcome {
  const [a, b] = state.scores;
  if (a === b) return { kind: 'draw' };
  return { kind: 'win', winner: a > b ? 0 : 1 };
}
