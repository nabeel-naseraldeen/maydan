import type { Seat } from '../game';
import {
  canPlay,
  colourOf,
  isUCard,
  isUColour,
  isWild,
  kindOf,
  matches,
  shuffledUDeck,
  uPoints,
  type UCardId,
  type UColour,
} from './cards';
import { U_RULES, uRounds } from './rules';
import type { UEvent, UIntent, URejectReason, URoundResult, UState } from './state';

export type UStep = { ok: true; state: UState } | { ok: false; reason: URejectReason };

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const ok = (state: UState): UStep => ({ ok: true, state });
const no = (reason: URejectReason): UStep => ({ ok: false, reason });
const pair = <T>(s: Seat, mine: T, theirs: T): [T, T] =>
  s === 0 ? [mine, theirs] : [theirs, mine];
const top = (s: UState): UCardId => s.discard[s.discard.length - 1];
const withEvent = (s: UState, event: UEvent): UState => ({ ...s, event, seq: s.seq + 1 });

export function newULobby(names: [string, string] = ['', ''], rounds = 0): UState {
  return {
    game: 'u',
    phase: 'lobby',
    names,
    round: 0,
    starter: 0,
    turn: 0,
    deadline: 0,
    stock: [],
    discard: [],
    hands: [[], []],
    colour: 0,
    needColour: false,
    hasDrawn: false,
    drawn: null,
    called: [false, false],
    catchable: null,
    totals: [0, 0],
    rounds: uRounds(rounds),
    results: [],
    rematch: [false, false],
    event: null,
    seq: 0,
  };
}

function shuffle<T>(a: T[], random: () => number): T[] {
  const d = [...a];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/** Draw `n` cards for `seat`, reshuffling the discard pile (all but its top) when the stock runs out. */
export function drawCards(
  s: UState,
  seat: Seat,
  n: number,
  random: () => number,
): { state: UState; cards: UCardId[] } {
  let stock = s.stock;
  let discard = s.discard;
  const cards: UCardId[] = [];
  for (let i = 0; i < n; i++) {
    if (!stock.length && discard.length > 1) {
      stock = shuffle(discard.slice(0, -1), random);
      discard = discard.slice(-1);
    }
    if (!stock.length) break;
    cards.push(stock[stock.length - 1]);
    stock = stock.slice(0, -1);
  }
  const hand = [...s.hands[seat], ...cards];
  const hands = pair(seat, hand, s.hands[other(seat)]);
  // a bigger hand ends any «واحدة!» state for that player
  const called = pair(seat, hand.length > 1 ? false : s.called[seat], s.called[other(seat)]);
  const catchable = s.catchable === seat && hand.length > 1 ? null : s.catchable;
  return { state: { ...s, stock, discard, hands, called, catchable }, cards };
}

/** Deal the next round: 7 each, turn up a card (never a wild +4), and apply its effect. */
export function dealURound(s: UState, random: () => number, now: number): UState {
  const round = s.round + 1;
  const starter: Seat = round === 1 ? (random() < 0.5 ? 0 : 1) : other(s.starter);
  let deck = shuffledUDeck(random);
  const n = U_RULES.handSize;
  const hands: [UCardId[], UCardId[]] = [deck.slice(0, n), deck.slice(n, 2 * n)];
  deck = deck.slice(2 * n);
  // the last card is the top of the stock
  while (kindOf(deck[deck.length - 1]) === 'wild4') deck = shuffle(deck, random);
  const first = deck[deck.length - 1];
  let st: UState = {
    ...s,
    phase: 'playing',
    round,
    starter,
    turn: starter,
    deadline: now + U_RULES.turnMs,
    stock: deck.slice(0, -1),
    discard: [first],
    hands,
    colour: colourOf(first) ?? 0,
    needColour: isWild(first),
    hasDrawn: false,
    drawn: null,
    called: [false, false],
    catchable: null,
    rematch: [false, false],
    event: { kind: 'deal' },
    seq: s.seq + 1,
  };
  // the starting card acts on the starter as if the other player had just played it
  const k = kindOf(first);
  if (k === 'skip' || k === 'reverse') st = { ...st, turn: other(starter) };
  if (k === 'draw2') {
    st = drawCards(st, starter, 2, random).state;
    st = { ...st, turn: other(starter) };
  }
  return st;
}

export function startUMatch(s: UState, random: () => number, now: number): UState {
  return dealURound({ ...s, round: 0, totals: [0, 0], results: [] }, random, now);
}

/** Apply a player's move. */
export function applyUIntent(
  s: UState,
  seat: Seat,
  intent: UIntent,
  random: () => number,
  now: number,
): UStep {
  if (intent?.type === 'rematch') {
    if (s.phase !== 'ended') return no('phase');
    const rematch: [boolean, boolean] = [...s.rematch];
    rematch[seat] = true;
    if (rematch[0] && rematch[1]) return ok(startUMatch(s, random, now));
    return ok({ ...s, rematch });
  }
  if (s.phase !== 'playing') return no('phase');
  if (intent?.type === 'catch') return catchPlayer(s, seat, random);
  if (s.turn !== seat) return no('not_your_turn');
  if (intent?.type === 'colour') return chooseColour(s, seat, intent.colour, now);
  if (s.needColour) return no('choose_colour');
  // any other move by the opponent closes the chance to catch
  const open: UState = s.catchable === other(seat) ? { ...s, catchable: null } : s;
  switch (intent?.type) {
    case 'play':
      return play(open, seat, intent.card, intent.colour, random, now);
    case 'draw':
      return draw(open, seat, random, now);
    case 'pass':
      if (!s.hasDrawn) return no('must_draw');
      return ok(nextTurn(withEvent(open, { kind: 'pass', seat }), other(seat), now));
    case 'call':
      if (s.hands[seat].length !== 2 || s.called[seat]) return no('cannot_call');
      return ok(
        withEvent(
          { ...open, called: pair(seat, true, s.called[other(seat)]) },
          { kind: 'call', seat },
        ),
      );
  }
  return no('phase');
}

function nextTurn(s: UState, turn: Seat, now: number): UState {
  return { ...s, turn, hasDrawn: false, drawn: null, deadline: now + U_RULES.turnMs };
}

function chooseColour(s: UState, seat: Seat, colour: unknown, now: number): UStep {
  if (!s.needColour) return no('phase');
  if (!isUColour(colour)) return no('need_colour');
  return ok({
    ...withEvent({ ...s, colour, needColour: false }, { kind: 'colour', seat, colour }),
    deadline: now + U_RULES.turnMs,
  });
}

function catchPlayer(s: UState, seat: Seat, random: () => number): UStep {
  const target = other(seat);
  if (s.catchable !== target) return no('cannot_catch');
  const r = drawCards({ ...s, catchable: null }, target, U_RULES.catchPenalty, random);
  return ok(withEvent(r.state, { kind: 'catch', seat, target }));
}

function play(
  s: UState,
  seat: Seat,
  card: unknown,
  colour: unknown,
  random: () => number,
  now: number,
): UStep {
  const hand = s.hands[seat];
  if (!isUCard(card) || !hand.includes(card)) return no('not_in_hand');
  if (s.hasDrawn && card !== s.drawn) return no('only_drawn');
  if (!matches(card, top(s), s.colour)) return no('no_match');
  if (!canPlay(card, hand, top(s), s.colour)) return no('wild4_has_colour');
  if (isWild(card) && !isUColour(colour)) return no('need_colour');
  const newColour = isWild(card) ? (colour as UColour) : colourOf(card)!;
  const left = hand.filter((c) => c !== card);
  const k = kindOf(card);
  const hit: 0 | 2 | 4 = k === 'draw2' ? 2 : k === 'wild4' ? 4 : 0;
  let st: UState = {
    ...s,
    hands: pair(seat, left, s.hands[other(seat)]),
    discard: [...s.discard, card],
    colour: newColour,
    called: pair(seat, left.length === 1 ? s.called[seat] : false, s.called[other(seat)]),
    catchable: left.length === 1 && !s.called[seat] ? seat : null,
  };
  if (hit) st = drawCards(st, other(seat), hit, random).state;
  st = withEvent(st, { kind: 'play', seat, card, colour: newColour, hit });
  if (!left.length) return ok(endURound(st, seat, now));
  // with two players, skip, reverse, +2 and wild +4 all give the same player another turn
  const again = k === 'skip' || k === 'reverse' || hit > 0;
  return ok(nextTurn(st, again ? seat : other(seat), now));
}

function draw(s: UState, seat: Seat, random: () => number, now: number): UStep {
  if (s.hasDrawn) return no('already_drew');
  const r = drawCards(s, seat, 1, random);
  const card = r.cards[0];
  let st = withEvent(r.state, { kind: 'draw', seat, count: r.cards.length, why: 'draw' });
  if (card === undefined) return ok(nextTurn(st, other(seat), now));
  const hand = st.hands[seat];
  if (canPlay(card, hand, top(st), st.colour)) {
    st = { ...st, hasDrawn: true, drawn: card };
    return ok(st);
  }
  return ok(nextTurn(st, other(seat), now));
}

/** Score the round: the winner gets the points left in the loser's hand. */
export function endURound(s: UState, winner: Seat, now: number): UState {
  const loser = other(winner);
  const points = s.hands[loser].reduce((sum, c) => sum + uPoints(c), 0);
  const result: URoundResult = { winner, points, left: [s.hands[0], s.hands[1]] };
  const totals: [number, number] = [...s.totals];
  totals[winner] += points;
  // a set number of rounds, or first to the target
  const done = s.rounds ? s.round >= s.rounds : totals[winner] >= U_RULES.target;
  return {
    ...withEvent(s, { kind: 'roundEnd', result }),
    phase: done ? 'ended' : 'roundEnd',
    totals,
    results: [...s.results, result],
    catchable: null,
    hasDrawn: false,
    drawn: null,
    deadline: done ? 0 : now + U_RULES.roundEndMs,
    rematch: [false, false],
  };
}

/** The colour a player holds most (for a wild chosen for them). */
export function bestColour(hand: UCardId[]): UColour {
  const n = [0, 0, 0, 0];
  for (const c of hand) {
    const col = colourOf(c);
    if (col !== null) n[col]++;
  }
  return n.indexOf(Math.max(...n)) as UColour;
}

/** The turn ran out: choose a colour if needed, draw one card if not drawn yet, and pass. */
export function timeoutUTurn(s: UState, random: () => number, now: number): UState {
  if (s.phase !== 'playing') return s;
  const seat = s.turn;
  let st: UState = { ...s, catchable: s.catchable === other(seat) ? null : s.catchable };
  if (st.needColour) st = { ...st, colour: bestColour(st.hands[seat]), needColour: false };
  if (!st.hasDrawn) {
    const r = drawCards(st, seat, 1, random);
    st = withEvent(r.state, { kind: 'draw', seat, count: r.cards.length, why: 'timeout' });
  }
  return nextTurn(st, other(seat), now);
}

/** The match winner once it has ended. */
export function uMatchWinner(s: UState): Seat | 'draw' | null {
  if (s.phase !== 'ended') return null;
  if (s.totals[0] === s.totals[1]) return 'draw';
  return s.totals[0] > s.totals[1] ? 0 : 1;
}
