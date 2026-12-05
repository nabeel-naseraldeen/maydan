import type { Seat } from '../game';
import { HAND_RULES } from './rules';
import { isCardId, isJoker, leftoverPoints, shuffle, shuffledDeck, type CardId } from './cards';
import { buildMeld, layOff, meldPoints, swapJoker, type Meld } from './melds';
import type { HandIntent, HandState, RejectReason, RoundResult, TurnPlay } from './state';

export type Step = { ok: true; state: HandState } | { ok: false; reason: RejectReason };

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const ok = (state: HandState): Step => ({ ok: true, state });
const no = (reason: RejectReason): Step => ({ ok: false, reason });

export function newLobby(names: [string, string] = ['', '']): HandState {
  return {
    game: 'hand',
    phase: 'lobby',
    names,
    round: 0,
    starter: 0,
    turn: 0,
    deadline: 0,
    stock: [],
    discard: [],
    hands: [[], []],
    table: [],
    opened: [false, false],
    drawn: false,
    taken: null,
    lastDrawn: null,
    totals: [0, 0],
    results: [],
    rematch: [false, false],
    nextMeldId: 1,
    event: null,
  };
}

/** Deal the next round (the first round's starter is random, then it alternates). */
export function dealRound(s: HandState, random: () => number, now: number): HandState {
  const round = s.round + 1;
  const starter: Seat = round === 1 ? (random() < 0.5 ? 0 : 1) : other(s.starter);
  const deck = shuffledDeck(random);
  const n = HAND_RULES.dealSize;
  const hands: [CardId[], CardId[]] = [[], []];
  hands[starter] = deck.slice(0, n + 1);
  hands[other(starter)] = deck.slice(n + 1, 2 * n + 1);
  return {
    ...s,
    phase: 'playing',
    round,
    starter,
    turn: starter,
    deadline: now + HAND_RULES.turnMs,
    stock: deck.slice(2 * n + 1),
    discard: [],
    hands,
    table: [],
    opened: [false, false],
    drawn: true, // the starter's first turn has no draw
    taken: null,
    lastDrawn: null,
    rematch: [false, false],
    event: { kind: 'deal' },
  };
}

/** Start a match from the lobby or after a finished match. */
export function startMatch(s: HandState, random: () => number, now: number): HandState {
  return dealRound({ ...s, round: 0, totals: [0, 0], results: [], nextMeldId: 1 }, random, now);
}

/** Apply a player's move. */
export function applyIntent(
  s: HandState,
  seat: Seat,
  intent: HandIntent,
  random: () => number,
  now: number,
): Step {
  if (intent.type === 'rematch') {
    if (s.phase !== 'ended') return no('phase');
    const rematch: [boolean, boolean] = [...s.rematch];
    rematch[seat] = true;
    if (rematch[0] && rematch[1]) return ok(startMatch(s, random, now));
    return ok({ ...s, rematch });
  }
  if (s.phase !== 'playing') return no('phase');
  if (s.turn !== seat) return no('not_your_turn');
  switch (intent.type) {
    case 'draw':
      return draw(s, intent.from, random, now);
    case 'undoTake':
      return undoTake(s, random, now);
    case 'endTurn':
      return endTurn(s, intent, now);
  }
  return no('phase');
}

function draw(s: HandState, from: 'stock' | 'discard', random: () => number, now: number): Step {
  if (s.drawn) return no('already_drew');
  const seat = s.turn;
  if (from === 'discard') {
    if (!s.discard.length) return no('empty_discard');
    const card = s.discard[s.discard.length - 1];
    const hands = withHand(s.hands, seat, [...s.hands[seat], card]);
    return ok({
      ...s,
      discard: s.discard.slice(0, -1),
      hands,
      drawn: true,
      taken: card,
      lastDrawn: null,
      event: { kind: 'draw', seat, from },
    });
  }
  const next = refill(s, random);
  if (!next) return ok(endRound(s, null, false, now));
  const card = next.stock[next.stock.length - 1];
  return ok({
    ...next,
    stock: next.stock.slice(0, -1),
    hands: withHand(next.hands, seat, [...next.hands[seat], card]),
    drawn: true,
    lastDrawn: card,
    event: { kind: 'draw', seat, from },
  });
}

/** Turn the discard pile (all but its top card) into a new stock when the stock is empty. */
function refill(s: HandState, random: () => number): HandState | null {
  if (s.stock.length) return s;
  if (s.discard.length <= 1) return null;
  const top = s.discard[s.discard.length - 1];
  return { ...s, stock: shuffle(s.discard.slice(0, -1), random), discard: [top] };
}

function undoTake(s: HandState, random: () => number, now: number): Step {
  if (s.taken === null) return no('phase');
  const seat = s.turn;
  const back: HandState = {
    ...s,
    hands: withHand(
      s.hands,
      seat,
      s.hands[seat].filter((c) => c !== s.taken),
    ),
    discard: [...s.discard, s.taken],
    drawn: false,
    taken: null,
    event: { kind: 'undoTake', seat },
  };
  return draw(back, 'stock', random, now);
}

const withHand = (h: [CardId[], CardId[]], seat: Seat, cards: CardId[]): [CardId[], CardId[]] =>
  seat === 0 ? [cards, h[1]] : [h[0], cards];

/** Check and apply a whole turn: swaps, new melds, lay-offs, then the discard. */
export function endTurn(s: HandState, play: TurnPlay, now: number, auto = false): Step {
  if (!s.drawn) return no('must_draw');
  const seat = s.turn;
  const opened = s.opened[seat];
  const melds = Array.isArray(play.melds) ? play.melds : [];
  const layoffs = Array.isArray(play.layoffs) ? play.layoffs : [];
  const swaps = Array.isArray(play.swaps) ? play.swaps : [];
  const hand = new Set(s.hands[seat]);
  const table = s.table.map((m) => ({ ...m }));
  const freed: CardId[] = [];

  if (!opened && (layoffs.length || swaps.length)) return no('not_opened');

  for (const sw of swaps) {
    if (!isCardId(sw?.card) || !hand.has(sw.card)) return no('not_in_hand');
    const i = table.findIndex((m) => m.id === sw.meld);
    if (i < 0) return no('bad_swap');
    const r = swapJoker(table[i], sw.card);
    if (!r) return no('bad_swap');
    table[i] = { ...table[i], ...r.meld };
    hand.delete(sw.card);
    hand.add(r.joker);
    freed.push(r.joker);
  }

  const used = new Set<CardId>();
  const take = (ids: unknown): CardId[] | null => {
    if (!Array.isArray(ids) || !ids.length) return null;
    for (const id of ids) if (!isCardId(id) || !hand.has(id) || used.has(id)) return null;
    ids.forEach((id) => used.add(id));
    return ids as CardId[];
  };

  let nextMeldId = s.nextMeldId;
  let points = 0;
  const added: Meld[] = [];
  for (const m of melds) {
    const ids = take(m?.cards);
    if (!ids) return no('not_in_hand');
    const built = buildMeld(ids, { jokerLow: !!m.low });
    if (!built) return no('bad_meld');
    points += meldPoints(built);
    added.push({ id: nextMeldId++, owner: seat, ...built });
  }
  if (!opened && added.length && points < HAND_RULES.openPoints) return no('opening_short');
  table.push(...added);

  for (const lo of layoffs) {
    const ids = take(lo?.cards);
    if (!ids) return no('not_in_hand');
    const i = table.findIndex((m) => m.id === lo.meld);
    if (i < 0) return no('bad_layoff');
    const built = layOff(table[i], ids);
    if (!built) return no('bad_layoff');
    table[i] = { ...table[i], ...built };
  }

  if (s.taken !== null && !used.has(s.taken)) return no('take_unused');
  if (freed.some((j) => !used.has(j))) return no('joker_unused');

  const left = [...hand].filter((c) => !used.has(c));
  let discard = s.discard;
  if (left.length === 0) {
    if (play.discard !== null && play.discard !== undefined) return no('no_discard_needed');
  } else {
    if (!isCardId(play.discard) || !left.includes(play.discard)) {
      return no(
        play.discard === null || play.discard === undefined ? 'must_discard' : 'not_in_hand',
      );
    }
    discard = [...s.discard, play.discard];
  }
  const remaining = left.filter((c) => c !== play.discard);
  // keep the player's own order for the cards they still hold
  const ordered = s.hands[seat].filter((c) => remaining.includes(c));
  for (const c of remaining) if (!ordered.includes(c)) ordered.push(c);

  const nowOpened = opened || added.length > 0;
  const next: HandState = {
    ...s,
    table,
    discard,
    hands: withHand(s.hands, seat, ordered),
    opened: seat === 0 ? [nowOpened, s.opened[1]] : [s.opened[0], nowOpened],
    nextMeldId,
    taken: null,
    lastDrawn: null,
    event: {
      kind: 'turn',
      seat,
      melded: added.length + layoffs.length > 0,
      discard: left.length ? play.discard : null,
      auto,
    },
  };
  if (ordered.length === 0) {
    // «هاند»: going out in one turn without having opened before, using only new melds
    return ok(endRound(next, seat, !opened && !layoffs.length && !swaps.length, now));
  }
  return ok({ ...next, turn: other(seat), drawn: false, deadline: now + HAND_RULES.turnMs });
}

/** Score the round and move to the result pause or the match end. */
export function endRound(s: HandState, winner: Seat | null, hand: boolean, now: number): HandState {
  const scores: [number, number] = [0, 0];
  for (const seat of [0, 1] as Seat[]) {
    if (seat === winner) {
      scores[seat] = hand ? HAND_RULES.handWin : HAND_RULES.win;
      continue;
    }
    const base = s.opened[seat]
      ? s.hands[seat].reduce((sum, c) => sum + leftoverPoints(c), 0)
      : HAND_RULES.neverOpened;
    scores[seat] = hand ? base * 2 : base;
  }
  const result: RoundResult = { winner, hand, scores, left: [s.hands[0], s.hands[1]] };
  const totals: [number, number] = [s.totals[0] + scores[0], s.totals[1] + scores[1]];
  const last = s.round >= HAND_RULES.rounds;
  return {
    ...s,
    phase: last ? 'ended' : 'roundEnd',
    totals,
    results: [...s.results, result],
    taken: null,
    lastDrawn: null,
    deadline: last ? 0 : now + HAND_RULES.roundEndMs,
    rematch: [false, false],
    event: { kind: 'roundEnd', result },
  };
}

/** The match winner once it has ended, or 'draw'. */
export function matchWinner(s: HandState): Seat | 'draw' | null {
  if (s.phase !== 'ended') return null;
  if (s.totals[0] === s.totals[1]) return 'draw';
  return s.totals[0] < s.totals[1] ? 0 : 1;
}

/** Timeout discard order: the highest-value natural card; a joker only as a last resort. */
const keep = (c: CardId) => (isJoker(c) ? -1 : leftoverPoints(c));

/**
 * The turn ran out: draw for the player if needed, return an unused taken
 * discard, and discard the card just drawn (or the highest-value card).
 */
export function timeoutTurn(s: HandState, random: () => number, now: number): HandState {
  if (s.phase !== 'playing') return s;
  let cur = s;
  if (cur.taken !== null) {
    const r = undoTake(cur, random, now);
    if (!r.ok) return s;
    cur = r.state;
  } else if (!cur.drawn) {
    const r = draw(cur, 'stock', random, now);
    if (!r.ok) return s;
    cur = r.state;
  }
  if (cur.phase !== 'playing') return cur; // the stock ran out
  const hand = cur.hands[cur.turn];
  const pick =
    cur.lastDrawn !== null && hand.includes(cur.lastDrawn)
      ? cur.lastDrawn
      : [...hand].sort((a, b) => keep(b) - keep(a))[0];
  const r = endTurn(cur, { melds: [], layoffs: [], swaps: [], discard: pick }, now, true);
  return r.ok ? r.state : cur;
}
