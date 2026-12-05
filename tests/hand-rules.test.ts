import { describe, expect, it } from 'vitest';
import {
  applyIntent,
  buildMeld,
  dealRound,
  DECK_SIZE,
  endRound,
  endTurn,
  HAND_RULES,
  isJoker,
  layOff,
  leftoverPoints,
  matchWinner,
  meldPoints,
  newLobby,
  rankOf,
  shuffledDeck,
  suitOf,
  swapJoker,
  timeoutTurn,
  viewFor,
  type CardId,
  type HandState,
  type Meld,
  type TurnPlay,
} from '../src/hand';
import { seededRandom } from '../src/content/rng';

const SUIT: Record<string, number> = { S: 0, H: 1, D: 2, C: 3 };
const RANK: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
/** c('7H'), c('AS', 1) for the second deck, c('X') / c('X', 1) for jokers. */
function c(code: string, deck = 0): CardId {
  if (code === 'X') return 104 + deck;
  const r = RANK[code.slice(0, -1)] ?? Number(code.slice(0, -1));
  return deck * 52 + SUIT[code.slice(-1)] * 13 + (r - 1);
}
const cs = (s: string) => s.split(' ').map((t) => (t.endsWith("'") ? c(t.slice(0, -1), 1) : c(t)));

const rng = () => seededRandom(42);
const play = (p: Partial<TurnPlay>): TurnPlay => ({
  melds: [],
  layoffs: [],
  swaps: [],
  discard: null,
  ...p,
});
/** A playing state with chosen hands, seat 0 to move and already drawn. */
function table(h0: CardId[], h1: CardId[], extra: Partial<HandState> = {}): HandState {
  return {
    ...newLobby(['أ', 'ب']),
    phase: 'playing',
    round: 1,
    hands: [h0, h1],
    stock: cs('2S 3S 4S 5S'),
    drawn: true,
    ...extra,
  };
}

describe('deck and deal', () => {
  it('has two decks and two jokers', () => {
    const d = shuffledDeck(rng());
    expect(new Set(d).size).toBe(DECK_SIZE);
    expect(d.filter(isJoker)).toHaveLength(2);
    const naturals = d.filter((x) => !isJoker(x));
    expect(naturals.filter((x) => rankOf(x) === 7 && suitOf(x) === 1)).toHaveLength(2);
  });

  it('deals 15 to the starter and 14 to the other, empty discard, and alternates the starter', () => {
    const s = dealRound(newLobby(), rng(), 0);
    expect(s.hands[s.starter]).toHaveLength(15);
    expect(s.hands[s.starter === 0 ? 1 : 0]).toHaveLength(14);
    expect(s.stock).toHaveLength(77);
    expect(s.discard).toHaveLength(0);
    expect(s.drawn).toBe(true); // first turn has no draw
    const s2 = dealRound({ ...s, phase: 'roundEnd' }, rng(), 0);
    expect(s2.starter).not.toBe(s.starter);
  });

  it('values cards', () => {
    expect(leftoverPoints(c('AS'))).toBe(11);
    expect(leftoverPoints(c('KD'))).toBe(10);
    expect(leftoverPoints(c('4C'))).toBe(4);
    expect(leftoverPoints(c('X'))).toBe(15);
  });
});

describe('melds', () => {
  it('accepts sets of distinct suits and rejects duplicate suits', () => {
    expect(buildMeld(cs('7H 7S 7C'))?.kind).toBe('set');
    expect(buildMeld(cs('7H 7S 7C 7D'))?.kind).toBe('set');
    expect(buildMeld(cs("7H 7H' 7S"))).toBeNull();
    expect(buildMeld(cs('7H 7S'))).toBeNull();
  });

  it('accepts runs with a low or high ace, never wrapping', () => {
    expect(buildMeld(cs('AC 2C 3C'))?.kind).toBe('run');
    expect(buildMeld(cs('QC KC AC'))?.kind).toBe('run');
    expect(buildMeld(cs('KC AC 2C'))).toBeNull();
    expect(buildMeld(cs('4C 5C 7C'))).toBeNull();
    expect(buildMeld(cs('4C 5H 6C'))).toBeNull();
  });

  it('allows one joker with at least two naturals and records what it stands for', () => {
    const run = buildMeld([c('4S'), c('X'), c('6S')])!;
    expect(run.cards[1].as).toEqual({ rank: 5, suit: 0 });
    expect(buildMeld([c('9D'), c('X'), c('X', 1)])).toBeNull();
    const end = buildMeld([c('5S'), c('6S'), c('X')])!;
    expect(end.cards[2].as).toEqual({ rank: 7, suit: 0 });
    const low = buildMeld([c('5S'), c('6S'), c('X')], { jokerLow: true })!;
    expect(low.cards[0].as).toEqual({ rank: 4, suit: 0 });
    const high = buildMeld([c('QS'), c('KS'), c('X')])!;
    expect(high.cards[2].as).toEqual({ rank: 1, suit: 0 });
    const set = buildMeld([c('9H'), c('9S'), c('X')])!;
    expect(set.cards.find((x) => x.as)?.as).toEqual({ rank: 9, suit: 2 });
  });

  it('counts points with the ace low only at the start of a run', () => {
    expect(meldPoints(buildMeld(cs('AC 2C 3C'))!)).toBe(6);
    expect(meldPoints(buildMeld(cs('QC KC AC'))!)).toBe(31);
    expect(meldPoints(buildMeld(cs('AS AH AD'))!)).toBe(33);
    expect(meldPoints(buildMeld([c('4S'), c('X'), c('6S')])!)).toBe(15);
  });

  const meld = (ids: CardId[], owner: 0 | 1 = 1): Meld => ({ id: 1, owner, ...buildMeld(ids)! });

  it('lays off on a run or set without moving its joker', () => {
    expect(layOff(meld(cs('5H 6H 7H')), [c('8H')])?.cards.map((x) => x.id)).toEqual(
      cs('5H 6H 7H 8H'),
    );
    expect(layOff(meld(cs('5H 6H 7H')), [c('9H')])).toBeNull();
    const withJoker = meld([c('4S'), c('X'), c('6S')]);
    expect(layOff(withJoker, [c('7S')])).not.toBeNull();
    expect(layOff(withJoker, [c('5S')])).toBeNull(); // that is a swap, not a lay-off
    expect(layOff(meld(cs('9H 9S 9C')), [c('9D')])?.cards).toHaveLength(4);
  });

  it('swaps a joker for its natural card', () => {
    const r = swapJoker(meld([c('4S'), c('X'), c('6S')]), c('5S'));
    expect(r?.joker).toBe(c('X'));
    expect(r?.meld.cards.map((x) => x.id)).toEqual(cs('4S 5S 6S'));
    expect(swapJoker(meld([c('4S'), c('X'), c('6S')]), c('5H'))).toBeNull();
  });
});

describe('turns', () => {
  it('requires a draw, then a discard', () => {
    const s = table(cs('2H 9C'), cs('3D'), { drawn: false });
    expect(endTurn(s, play({ discard: c('2H') }), 0)).toEqual({ ok: false, reason: 'must_draw' });
    const r = applyIntent(s, 0, { type: 'draw', from: 'stock' }, rng(), 0);
    expect(r.ok && r.state.hands[0]).toHaveLength(3);
    const e = r.ok ? endTurn(r.state, play({}), 0) : null;
    expect(e).toEqual({ ok: false, reason: 'must_discard' });
    const done = r.ok ? endTurn(r.state, play({ discard: c('9C') }), 1000) : null;
    expect(done?.ok && done.state.turn).toBe(1);
    expect(done?.ok && done.state.discard).toEqual([c('9C')]);
  });

  it('rejects moves out of turn', () => {
    const s = table(cs('2H'), cs('3D'));
    expect(applyIntent(s, 1, { type: 'draw', from: 'stock' }, rng(), 0)).toEqual({
      ok: false,
      reason: 'not_your_turn',
    });
  });

  it('needs 51 points to open and no lay-offs before opening', () => {
    const s = table(cs('KH KS KC 2D 3D 4D 9C'), cs('3D'));
    // 30 + 9 = 39
    expect(
      endTurn(
        s,
        play({ melds: [{ cards: cs('KH KS KC') }, { cards: cs('2D 3D 4D') }], discard: c('9C') }),
        0,
      ),
    ).toEqual({ ok: false, reason: 'opening_short' });
    const s2 = table(cs('KH KS KC QD JD 10D 9C'), cs('3D'));
    const r = endTurn(
      s2,
      play({ melds: [{ cards: cs('KH KS KC') }, { cards: cs('10D JD QD') }], discard: c('9C') }),
      0,
    );
    expect(r.ok && r.state.opened).toEqual([true, false]);
    expect(r.ok && r.state.table).toHaveLength(2);
    const before = table(cs('8H 2C'), cs('3D'), {
      table: [{ id: 1, owner: 1, ...buildMeld(cs('5H 6H 7H'))! }],
    });
    expect(
      endTurn(before, play({ layoffs: [{ meld: 1, cards: [c('8H')] }], discard: c('2C') }), 0),
    ).toEqual({
      ok: false,
      reason: 'not_opened',
    });
  });

  it('lets an opened player lay off on the opponent and swap a joker that must be used', () => {
    const tbl: Meld[] = [
      { id: 1, owner: 1, ...buildMeld(cs('5H 6H 7H'))! },
      { id: 2, owner: 1, ...buildMeld([c('4S'), c('X'), c('6S')])! },
    ];
    const s = table(cs('8H 5S 9D 9S 9C 2C'), cs('3D'), { table: tbl, opened: [true, true] });
    const r = endTurn(s, play({ layoffs: [{ meld: 1, cards: [c('8H')] }], discard: c('2C') }), 0);
    expect(r.ok && r.state.table[0].cards).toHaveLength(4);
    expect(endTurn(s, play({ swaps: [{ meld: 2, card: c('5S') }], discard: c('2C') }), 0)).toEqual({
      ok: false,
      reason: 'joker_unused',
    });
    const used = endTurn(
      s,
      play({
        swaps: [{ meld: 2, card: c('5S') }],
        melds: [{ cards: [c('9D'), c('9S'), c('X')] }],
        discard: c('2C'),
      }),
      0,
    );
    expect(used.ok).toBe(true);
  });

  it('requires a taken discard to be used, and undoTake draws from the stock instead', () => {
    const s = table(cs('9H 9S QD KD 2C 3C 4C'), cs('3D'), {
      drawn: false,
      discard: [c('9C')],
      opened: [true, false],
    });
    const t = applyIntent(s, 0, { type: 'draw', from: 'discard' }, rng(), 0);
    if (!t.ok) throw new Error();
    expect(t.state.taken).toBe(c('9C'));
    expect(endTurn(t.state, play({ discard: c('2C') }), 0)).toEqual({
      ok: false,
      reason: 'take_unused',
    });
    expect(
      endTurn(t.state, play({ melds: [{ cards: cs('9H 9S 9C') }], discard: c('2C') }), 0).ok,
    ).toBe(true);
    const u = applyIntent(t.state, 0, { type: 'undoTake' }, rng(), 0);
    expect(u.ok && u.state.discard).toEqual([c('9C')]);
    expect(u.ok && u.state.taken).toBeNull();
    expect(u.ok && u.state.hands[0]).toHaveLength(8);
  });

  it('reshuffles the discard pile into a new stock, keeping the top card', () => {
    const s = table(cs('2H'), cs('3D'), { drawn: false, stock: [], discard: cs('4H 5H 6H 7H') });
    const r = applyIntent(s, 0, { type: 'draw', from: 'stock' }, rng(), 0);
    expect(r.ok && r.state.discard).toEqual([c('7H')]);
    expect(r.ok && r.state.stock).toHaveLength(2);
    const dry = table(cs('2H'), cs('3D'), { drawn: false, stock: [], discard: cs('4H') });
    const end = applyIntent(dry, 0, { type: 'draw', from: 'stock' }, rng(), 0);
    expect(end.ok && end.state.results[0].winner).toBeNull();
  });
});

describe('round end and scoring', () => {
  it('wins with the last discard: -30 and the opponent counts leftovers', () => {
    const s = table(cs('2H 3H 4H 9C'), cs('AS KD 4C'), { opened: [true, true] });
    const r = endTurn(s, play({ melds: [{ cards: cs('2H 3H 4H') }], discard: c('9C') }), 0);
    if (!r.ok) throw new Error(r.reason);
    expect(r.state.phase).toBe('roundEnd');
    expect(r.state.results[0]).toMatchObject({ winner: 0, hand: false, scores: [-30, 25] });
  });

  it('scores 100 for never opening', () => {
    const s = table(cs('2H 3H 4H 9C'), cs('AS KD 4C'), { opened: [true, false] });
    const r = endTurn(s, play({ melds: [{ cards: cs('2H 3H 4H') }], discard: c('9C') }), 0);
    expect(r.ok && r.state.results[0].scores).toEqual([-30, 100]);
  });

  it('scores a «هاند»: -60 and doubled', () => {
    const hand = cs('AH 2H 3H 4H 5H 6H 7H KS KC KD QS QC QD 8D 9C');
    const s = table(hand, cs('AS KD 4C'), { opened: [false, true] });
    const r = endTurn(
      s,
      play({
        melds: [
          { cards: cs('AH 2H 3H 4H 5H 6H 7H') },
          { cards: cs('KS KC KD') },
          { cards: cs('QS QC QD') },
        ],
        discard: c('9C'),
      }),
      0,
    );
    // 8D kept: an ordinary opening turn, not a win
    expect(r.ok && r.state.phase).toBe('playing');
    const s2 = table(
      hand.filter((x) => x !== c('8D')),
      cs('AS KD 4C'),
      { opened: [false, false] },
    );
    const r2 = endTurn(
      s2,
      play({
        melds: [
          { cards: cs('AH 2H 3H 4H 5H 6H 7H') },
          { cards: cs('KS KC KD') },
          { cards: cs('QS QC QD') },
        ],
        discard: c('9C'),
      }),
      0,
    );
    if (!r2.ok) throw new Error(r2.reason);
    expect(r2.state.results[0]).toMatchObject({ winner: 0, hand: true, scores: [-60, 200] });
  });

  it('ends the match after the last round; lower total wins, equal is a draw', () => {
    const s = table([], [], { round: HAND_RULES.rounds, totals: [70, 150], opened: [true, true] });
    const e = endRound({ ...s, hands: [[], cs('2C')] }, 0, false, 0);
    expect(e.phase).toBe('ended');
    expect(e.totals).toEqual([40, 152]);
    expect(matchWinner(e)).toBe(0);
    expect(matchWinner({ ...e, totals: [10, 10] })).toBe('draw');
  });

  it('starts a rematch once both agree', () => {
    const s = { ...table([], []), phase: 'ended' as const, totals: [5, 9] as [number, number] };
    const a = applyIntent(s, 0, { type: 'rematch' }, rng(), 0);
    expect(a.ok && a.state.phase).toBe('ended');
    const b = a.ok ? applyIntent(a.state, 1, { type: 'rematch' }, rng(), 0) : null;
    expect(b?.ok && b.state.phase).toBe('playing');
    expect(b?.ok && b.state.totals).toEqual([0, 0]);
    expect(b?.ok && b.state.round).toBe(1);
  });
});

describe('timeout and views', () => {
  it('draws and discards the drawn card on timeout', () => {
    const s = table(cs('2H'), cs('3D'), { drawn: false });
    const t = timeoutTurn(s, rng(), 0);
    expect(t.turn).toBe(1);
    expect(t.hands[0]).toEqual(cs('2H'));
    expect(t.discard).toEqual([c('5S')]); // the stock top
  });

  it('returns an unused taken discard on timeout', () => {
    const s = table(cs('2H 3C'), cs('3D'), { drawn: true, taken: c('3C'), discard: [] });
    const t = timeoutTurn(s, rng(), 0);
    expect(t.turn).toBe(1);
    expect(t.hands[0]).toContain(c('2H'));
    expect(t.discard[0]).toBe(c('3C'));
  });

  it('never puts the opponent hand or the stock order in a view', () => {
    const s = dealRound(newLobby(), rng(), 0);
    const json = JSON.stringify(viewFor(s, 1));
    const v = JSON.parse(json);
    expect(v.hand).toEqual(s.hands[1]);
    expect(v.opponentCount).toBe(s.hands[0].length);
    expect(json).not.toContain('"stock"');
    expect(json).not.toContain('"hands"');
    expect(v.stockCount).toBe(77);
  });
});
