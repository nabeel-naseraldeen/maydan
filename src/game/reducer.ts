import {
  ANSWER_MS,
  CATEGORIES_PER_PLAYER,
  CUT_ANSWER_MS,
  STEAL_MS,
  type Action,
  type Column,
  type GameState,
  type Lifelines,
  type Seat,
} from './types';

const freshLifelines = (): Lifelines => ({ removeTwo: false, double: false, timeCut: false });

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export function createGame(available: string[], names: [string, string] = ['', '']): GameState {
  return {
    phase: 'categories',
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
  };
}

/** Seat whose turn it is to pick a category (picks alternate, room creator first). */
export const pickingSeat = (state: GameState): Seat => (state.picks.length % 2 === 0 ? 0 : 1);

export const totalPicks = () => CATEGORIES_PER_PLAYER * 2;

/** Which lifelines `seat` may use right now. */
export function canUseLifeline(state: GameState, seat: Seat): Lifelines {
  const used = state.used[seat];
  const onTurn = state.turn === seat;
  const inBoard = state.phase === 'board' && onTurn;
  const answering =
    state.phase === 'question' &&
    state.active?.stage === 'answer' &&
    state.active.answerer === seat;
  return {
    removeTwo: !used.removeTwo && answering,
    double: !used.double && inBoard && !state.doublePending,
    timeCut: !used.timeCut && (inBoard || answering),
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
  return columns.every(
    (c, i) =>
      c.categoryId === state.picks[i] &&
      c.tiles.length === 3 &&
      c.tiles.every((t, r) => t.points === [200, 400, 600][r] && !t.closed),
  );
}

/** Close the active tile and move to the reveal phase. */
function resolve(
  state: GameState,
  scoredBy: Seat | null,
  lastPick: { seat: Seat; option: number | null },
): GameState {
  const a = state.active!;
  const tile = state.columns[a.col].tiles[a.row];
  const gained =
    scoredBy === null ? 0 : tile.points * (a.double && scoredBy === state.turn ? 2 : 1);
  const scores: [number, number] = [...state.scores];
  if (scoredBy !== null) scores[scoredBy] += gained;

  const columns = state.columns.map((c, ci) =>
    ci !== a.col
      ? c
      : {
          ...c,
          tiles: c.tiles.map((t, ri) =>
            ri === a.row ? { ...t, closed: true, wonBy: scoredBy } : t,
          ) as Column['tiles'],
        },
  );
  const picks =
    a.stage === 'steal' ? [{ seat: state.turn, option: a.wrongPick }, lastPick] : [lastPick];

  return {
    ...state,
    phase: 'reveal',
    columns,
    scores,
    active: null,
    doublePending: false,
    turn: other(state.turn),
    reveal: { col: a.col, row: a.row, correct: tile.question.answer, scoredBy, gained, picks },
  };
}

/** Wrong answer or timeout by the turn player: hand the tile to the opponent. */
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
      hidden: wrongPick === null ? [] : [wrongPick],
      wrongPick,
    },
  };
}

function wrongOrTimeout(state: GameState, option: number | null, now: number): GameState {
  const a = state.active!;
  if (a.stage === 'answer') return startSteal(state, option, now);
  return resolve(state, null, { seat: a.answerer, option });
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
      return { ...state, picks, phase: picks.length === totalPicks() ? 'building' : 'categories' };
    }

    case 'setBoard': {
      if (state.phase !== 'building' || !validColumns(state, action.columns)) return state;
      return { ...state, columns: action.columns, phase: 'board', turn: 0 };
    }

    case 'openTile': {
      if (state.phase !== 'board' || action.seat !== state.turn) return state;
      const tile = state.columns[action.col]?.tiles[action.row];
      if (!tile || tile.closed) return state;
      const cut = state.timeCutOn === action.seat;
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
          stage: 'answer',
          answerer: action.seat,
          deadline: action.now + limit,
          limit,
          hidden: [],
          wrongPick: null,
          double: state.doublePending,
        },
      };
    }

    case 'answer': {
      const a = state.active;
      if (state.phase !== 'question' || !a || action.seat !== a.answerer) return state;
      if (action.option < 0 || action.option > 3 || a.hidden.includes(action.option)) return state;
      if (action.now > a.deadline) return wrongOrTimeout(state, null, action.now);
      const correct = state.columns[a.col].tiles[a.row].question.answer;
      if (action.option === correct) {
        return resolve(state, action.seat, { seat: action.seat, option: action.option });
      }
      return wrongOrTimeout(state, action.option, action.now);
    }

    case 'timeout': {
      const a = state.active;
      if (state.phase !== 'question' || !a || action.now < a.deadline) return state;
      return wrongOrTimeout(state, null, action.now);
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
      const wrong = [0, 1, 2, 3].filter((i) => i !== q.answer);
      const keep = wrong[hash(`${q.id}:${action.now}`) % wrong.length];
      return {
        ...state,
        used,
        active: { ...a, hidden: wrong.filter((i) => i !== keep) },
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
      return { ...createGame(state.available, state.names), round: state.round + 1 };
    }
  }
}

export type Outcome = { kind: 'win'; winner: Seat } | { kind: 'draw' };

export function outcome(state: GameState): Outcome {
  const [a, b] = state.scores;
  if (a === b) return { kind: 'draw' };
  return { kind: 'win', winner: a > b ? 0 : 1 };
}
