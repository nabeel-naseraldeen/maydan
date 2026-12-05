import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/content/rng';
import type { Seat } from '../src/game';
import {
  applyUIntent,
  botUStep,
  canPlay,
  colourOf,
  dealURound,
  kindOf,
  newULobby,
  numberOf,
  shuffledUDeck,
  startUMatch,
  timeoutUTurn,
  U_RULES,
  uPoints,
  uViewFor,
  type UCardId,
  type UIntent,
  type UState,
} from '../src/u';

// colours: 0 teal, 1 gold, 2 coral, 3 violet
const num = (col: number, n: number, copy = 0): UCardId =>
  col * 25 + (n === 0 ? 0 : 2 * n - 1 + copy);
const skip = (col: number) => col * 25 + 19;
const rev = (col: number) => col * 25 + 21;
const plus2 = (col: number) => col * 25 + 23;
const WILD = 100;
const WILD4 = 104;
const rnd = seededRandom(7);
const NOW = 1000;

function table(patch: Partial<UState>): UState {
  return {
    ...newULobby(['أ', 'ب']),
    phase: 'playing',
    round: 1,
    stock: Array.from({ length: 40 }, (_, i) => num(i % 4, (i % 9) + 1, 1)),
    discard: [num(1, 7)],
    colour: 1,
    hands: [
      [num(3, 7), num(0, 3), num(2, 5)],
      [num(1, 2), num(0, 9), num(3, 4)],
    ],
    deadline: NOW + U_RULES.turnMs,
    ...patch,
  };
}
const act = (s: UState, seat: Seat, intent: UIntent) => applyUIntent(s, seat, intent, rnd, NOW);
const okState = (s: UState, seat: Seat, intent: UIntent) => {
  const r = act(s, seat, intent);
  if (!r.ok) throw new Error(`refused: ${r.reason}`);
  return r.state;
};

describe('U deck', () => {
  it('has 108 cards: 76 numbers, 24 coloured actions, 8 wild', () => {
    const deck = shuffledUDeck(rnd);
    expect(new Set(deck).size).toBe(108);
    const kinds = deck.map(kindOf);
    expect(kinds.filter((k) => k === 'number')).toHaveLength(76);
    expect(kinds.filter((k) => ['skip', 'reverse', 'draw2'].includes(k))).toHaveLength(24);
    expect(kinds.filter((k) => k === 'wild' || k === 'wild4')).toHaveLength(8);
    for (const col of [0, 1, 2, 3]) {
      const mine = deck.filter((c) => colourOf(c) === col && kindOf(c) === 'number');
      expect(mine.filter((c) => numberOf(c) === 0)).toHaveLength(1);
      for (let n = 1; n <= 9; n++) expect(mine.filter((c) => numberOf(c) === n)).toHaveLength(2);
    }
  });

  it('scores cards: numbers at face value, actions 20, wild 50', () => {
    expect(uPoints(num(2, 7))).toBe(7);
    expect(uPoints(skip(0))).toBe(20);
    expect(uPoints(plus2(3))).toBe(20);
    expect(uPoints(WILD)).toBe(50);
    expect(uPoints(WILD4)).toBe(50);
  });
});

describe('U deal', () => {
  it('deals 7 each, turns one card and leaves 93 in the stock', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = startUMatch(newULobby(['أ', 'ب']), seededRandom(seed), NOW);
      expect(s.discard).toHaveLength(1);
      expect(kindOf(s.discard[0])).not.toBe('wild4');
      const k = kindOf(s.discard[0]);
      if (k === 'draw2') {
        expect(s.hands[s.starter]).toHaveLength(9);
        expect(s.stock).toHaveLength(91);
        expect(s.turn).not.toBe(s.starter);
      } else {
        expect(s.hands[0]).toHaveLength(7);
        expect(s.hands[1]).toHaveLength(7);
        expect(s.stock).toHaveLength(93);
      }
      if (k === 'skip' || k === 'reverse') expect(s.turn).not.toBe(s.starter);
      if (k === 'wild') expect(s.needColour).toBe(true);
    }
  });

  it('alternates the starting player', () => {
    const s1 = startUMatch(newULobby(), seededRandom(3), NOW);
    const s2 = dealURound({ ...s1, phase: 'roundEnd' }, seededRandom(4), NOW);
    expect(s2.starter).not.toBe(s1.starter);
  });

  it('a starting wild lets the starter choose the colour first', () => {
    const s = table({ discard: [WILD], needColour: true, turn: 0 });
    expect(act(s, 0, { type: 'play', card: num(3, 7) })).toEqual({
      ok: false,
      reason: 'choose_colour',
    });
    const t = okState(s, 0, { type: 'colour', colour: 3 });
    expect(t.colour).toBe(3);
    expect(okState(t, 0, { type: 'play', card: num(3, 7) }).turn).toBe(1);
  });
});

describe('U turns', () => {
  it('plays a card matching by number and changes the colour', () => {
    const s = okState(table({}), 0, { type: 'play', card: num(3, 7) });
    expect(s.colour).toBe(3);
    expect(s.turn).toBe(1);
    expect(s.hands[0]).toHaveLength(2);
  });

  it('refuses a card that does not match', () => {
    expect(act(table({}), 0, { type: 'play', card: num(0, 3) })).toEqual({
      ok: false,
      reason: 'no_match',
    });
  });

  it('refuses moves out of turn', () => {
    expect(act(table({}), 1, { type: 'draw' })).toEqual({ ok: false, reason: 'not_your_turn' });
  });

  it('a drawn card that fits may be played or kept', () => {
    const s = table({ stock: [num(1, 4)] });
    const d = okState(s, 0, { type: 'draw' });
    expect(d.turn).toBe(0);
    expect(d.drawn).toBe(num(1, 4));
    expect(act(d, 0, { type: 'play', card: num(3, 7) })).toEqual({
      ok: false,
      reason: 'only_drawn',
    });
    expect(act(d, 0, { type: 'draw' })).toEqual({ ok: false, reason: 'already_drew' });
    expect(okState(d, 0, { type: 'play', card: num(1, 4) }).turn).toBe(1);
    expect(okState(d, 0, { type: 'pass' }).turn).toBe(1);
  });

  it('a drawn card that does not fit ends the turn', () => {
    const s = okState(table({ stock: [num(0, 1)] }), 0, { type: 'draw' });
    expect(s.turn).toBe(1);
    expect(s.hands[0]).toContain(num(0, 1));
  });

  it('cannot pass without drawing', () => {
    expect(act(table({}), 0, { type: 'pass' })).toEqual({ ok: false, reason: 'must_draw' });
  });

  it('reshuffles the discard pile when the stock runs out', () => {
    const discard = Array.from({ length: 20 }, (_, i) => num(i % 4, (i % 9) + 1));
    discard[19] = num(1, 7);
    const s = okState(table({ stock: [], discard }), 0, { type: 'draw' });
    expect(s.discard).toEqual([num(1, 7)]);
    expect(s.stock.length + s.hands[0].length).toBe(19 + 3);
  });

  it('passes when no card is left to draw', () => {
    const s = okState(table({ stock: [], discard: [num(1, 7)] }), 0, { type: 'draw' });
    expect(s.turn).toBe(1);
    expect(s.hands[0]).toHaveLength(3);
  });

  it('skip and reverse give the same player another turn', () => {
    const base = table({ hands: [[skip(1), rev(1), num(0, 1)], [num(2, 2)]] });
    const a = okState(base, 0, { type: 'play', card: skip(1) });
    expect(a.turn).toBe(0);
    expect(okState(a, 0, { type: 'play', card: rev(1) }).turn).toBe(0);
  });

  it('+2 makes the opponent draw two and lose their turn', () => {
    const s = okState(table({ hands: [[plus2(1), num(0, 1)], [num(2, 2)]] }), 0, {
      type: 'play',
      card: plus2(1),
    });
    expect(s.hands[1]).toHaveLength(3);
    expect(s.turn).toBe(0);
  });

  it('wild +4 needs no card of the colour to match', () => {
    const has = table({ hands: [[WILD4, num(1, 3)], [num(2, 2)]] });
    expect(act(has, 0, { type: 'play', card: WILD4, colour: 2 })).toEqual({
      ok: false,
      reason: 'wild4_has_colour',
    });
    const s = okState(table({ hands: [[WILD4, num(0, 3), num(0, 4)], [num(2, 2)]] }), 0, {
      type: 'play',
      card: WILD4,
      colour: 2,
    });
    expect(s.colour).toBe(2);
    expect(s.hands[1]).toHaveLength(5);
    expect(s.turn).toBe(0);
  });

  it('a wild needs a colour', () => {
    const s = table({ hands: [[WILD, num(0, 3)], [num(2, 2)]] });
    expect(act(s, 0, { type: 'play', card: WILD })).toEqual({ ok: false, reason: 'need_colour' });
    expect(okState(s, 0, { type: 'play', card: WILD, colour: 0 }).colour).toBe(0);
  });

  it('a wild +4 is playable on anything when the colour is missing', () => {
    expect(canPlay(WILD4, [WILD4, num(2, 1)], num(1, 7), 1)).toBe(true);
  });
});

describe('«واحدة!»', () => {
  const two = table({
    hands: [
      [num(1, 3), num(0, 5)],
      [num(2, 2), num(2, 3)],
    ],
  });

  it('called in time cannot be caught', () => {
    const c = okState(two, 0, { type: 'call' });
    const p = okState(c, 0, { type: 'play', card: num(1, 3) });
    expect(p.catchable).toBeNull();
    expect(act(p, 1, { type: 'catch' })).toEqual({ ok: false, reason: 'cannot_catch' });
  });

  it('forgetting lets the opponent catch for two cards', () => {
    const p = okState(two, 0, { type: 'play', card: num(1, 3) });
    expect(p.catchable).toBe(0);
    const c = okState(p, 1, { type: 'catch' });
    expect(c.hands[0]).toHaveLength(3);
    expect(c.catchable).toBeNull();
  });

  it('too late once the opponent moves', () => {
    const p = okState(two, 0, { type: 'play', card: num(1, 3) });
    const d = okState({ ...p, stock: [num(0, 8)] }, 1, { type: 'draw' });
    expect(d.catchable).toBeNull();
  });

  it('can only call with two cards on one’s turn', () => {
    expect(act(table({}), 0, { type: 'call' })).toEqual({ ok: false, reason: 'cannot_call' });
  });
});

describe('U round and match', () => {
  it('the last card wins and scores the opponent’s hand', () => {
    const s = okState(table({ hands: [[num(1, 3)], [num(2, 7), skip(0), WILD]] }), 0, {
      type: 'play',
      card: num(1, 3),
    });
    expect(s.phase).toBe('roundEnd');
    expect(s.results[0]).toMatchObject({ winner: 0, points: 77 });
    expect(s.totals).toEqual([77, 0]);
  });

  it('a final +2 still makes the opponent draw', () => {
    const s = okState(
      table({ hands: [[plus2(1)], [num(2, 7)]], stock: [num(0, 1), num(0, 2)] }),
      0,
      {
        type: 'play',
        card: plus2(1),
      },
    );
    expect(s.results[0].points).toBe(7 + 1 + 2);
  });

  it('reaching 500 ends the match and a rematch restarts it', () => {
    const s = okState(table({ hands: [[num(1, 3)], [WILD]], totals: [480, 100] }), 0, {
      type: 'play',
      card: num(1, 3),
    });
    expect(s.phase).toBe('ended');
    const a = okState(s, 0, { type: 'rematch' });
    expect(a.phase).toBe('ended');
    const b = okState(a, 1, { type: 'rematch' });
    expect(b.phase).toBe('playing');
    expect(b.totals).toEqual([0, 0]);
  });

  it('a timed-out turn draws one card and passes', () => {
    const s = timeoutUTurn(table({ stock: [num(1, 4)] }), rnd, NOW);
    expect(s.hands[0]).toHaveLength(4);
    expect(s.turn).toBe(1);
  });
});

describe('U view', () => {
  it('never shows the opponent’s cards or the stock order', () => {
    const s = startUMatch(newULobby(['أ', 'ب']), seededRandom(11), NOW);
    const json = JSON.stringify(uViewFor(s, 1));
    const v = JSON.parse(json);
    expect(v.hand).toEqual(s.hands[1]);
    expect(v.opponentCount).toBe(s.hands[0].length);
    expect(json).not.toContain(JSON.stringify(s.hands[0]));
    expect(json).not.toContain(JSON.stringify(s.stock.slice(-5)));
    expect(v).not.toHaveProperty('stock');
  });
});

describe('U bot', () => {
  const rand = () => 0.5;
  it('wins with its last card', () => {
    const s = table({ hands: [[num(1, 9)], [num(2, 2)]] });
    expect(botUStep(s, 0, rand)).toEqual({ type: 'play', card: num(1, 9) });
  });

  it('attacks when the opponent is low', () => {
    const s = table({ hands: [[num(1, 9), plus2(1), num(1, 2)], [num(2, 2)]] });
    expect(botUStep(s, 0, rand)).toEqual({ type: 'play', card: plus2(1) });
  });

  it('keeps wild cards and plays its most-held colour', () => {
    const s = table({
      hands: [
        [WILD, num(3, 7), num(1, 2), num(3, 1), num(3, 2)],
        [1, 2, 3, 4, 5, 6].map((n) => num(2, n)),
      ],
    });
    expect(botUStep(s, 0, rand)).toEqual({ type: 'play', card: num(3, 7) });
  });

  it('draws when it cannot play, and calls «واحدة!»', () => {
    expect(botUStep(table({ hands: [[num(0, 3)], [num(2, 2)]] }), 0, rand)).toEqual({
      type: 'draw',
    });
    const s = table({ hands: [[num(1, 3), num(0, 5)], [num(2, 2)]] });
    expect(botUStep(s, 0, rand)).toEqual({ type: 'call' });
  });

  it('plays whole matches against itself with no refused move', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const random = seededRandom(seed);
      let s = startUMatch(newULobby(['أ', 'ب']), random, NOW);
      let steps = 0;
      while (s.phase !== 'ended' && steps < 20000) {
        steps++;
        if (s.phase === 'roundEnd') {
          s = dealURound(s, random, NOW);
          continue;
        }
        const seat = s.turn;
        const r = applyUIntent(s, seat, botUStep(s, seat, random), random, NOW);
        if (!r.ok) throw new Error(`seed ${seed}: refused ${r.reason}`);
        s = r.state;
        // the other bot catches a forgotten call half the time
        const opp: Seat = seat === 0 ? 1 : 0;
        if (s.catchable === seat && random() < 0.5) {
          const c = applyUIntent(s, opp, { type: 'catch' }, random, NOW);
          if (!c.ok) throw new Error(`seed ${seed}: catch refused ${c.reason}`);
          s = c.state;
        }
      }
      expect(s.phase).toBe('ended');
      expect(Math.max(...s.totals)).toBeGreaterThanOrEqual(500);
    }
  });
});
