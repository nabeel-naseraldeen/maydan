import { describe, expect, it } from 'vitest';
import {
  applyIntent,
  bestPlan,
  botDraw,
  botTurn,
  dealRound,
  HAND_RULES,
  newLobby,
  startMatch,
  type CardId,
  type HandState,
} from '../src/hand';
import { seededRandom } from '../src/content/rng';

const SUIT: Record<string, number> = { S: 0, H: 1, D: 2, C: 3 };
const RANK: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
function c(code: string, deck = 0): CardId {
  if (code === 'X') return 104 + deck;
  const r = RANK[code.slice(0, -1)] ?? Number(code.slice(0, -1));
  return deck * 52 + SUIT[code.slice(-1)] * 13 + (r - 1);
}
const cs = (s: string) => s.split(' ').map((t) => (t.endsWith("'") ? c(t.slice(0, -1), 1) : c(t)));

describe('bot planning', () => {
  it('finds the best disjoint melds', () => {
    const plan = bestPlan(cs('QS QH QD 10S JS KS 5C 7D'));
    // 10-J-Q-K of spades (40) beats the queens (30); the queens cannot share QS
    expect(plan.points).toBe(40);
    expect(plan.melds).toHaveLength(1);
  });

  it('uses a joker to complete a meld', () => {
    const plan = bestPlan(cs('KS KH X 2C 9D'));
    expect(plan.points).toBe(30);
  });

  it('takes the discard only when it can open with it', () => {
    const lobby = newLobby(['أ', 'ب']);
    const s0 = startMatch(lobby, seededRandom(1), 0);
    const s: HandState = {
      ...s0,
      turn: 1,
      drawn: false,
      hands: [s0.hands[0], cs('KS KH KD QS QH QD 2C 5D 9H')],
      discard: [c('JS')],
      opened: [false, false],
    };
    // KKK (30) + QQQ (30) = 60 already opens; JS adds nothing to a meld here
    expect(botDraw(s, 1)).toEqual({ type: 'draw', from: 'stock' });
    // J♦ completes J-Q-K♦ but 30 points cannot open: draw from the stock
    const s2 = {
      ...s,
      hands: [s.hands[0], cs('QD KD 2C 5H 9S')] as HandState['hands'],
      discard: [c('JD')],
    };
    expect(botDraw(s2, 1)).toEqual({ type: 'draw', from: 'stock' });
    // once opened, any meld is worth taking the discard for
    expect(botDraw({ ...s2, opened: [false, true] }, 1)).toEqual({ type: 'draw', from: 'discard' });
  });

  it('does not open below 51 points', () => {
    const s0 = startMatch(newLobby(['أ', 'ب']), seededRandom(2), 0);
    const s: HandState = {
      ...s0,
      turn: 1,
      drawn: true,
      taken: null,
      hands: [s0.hands[0], cs('2S 3S 4S 5H 5D 5C 9H KD')],
      opened: [false, false],
    };
    const t = botTurn(s, 1);
    expect(t.type).toBe('endTurn');
    if (t.type === 'endTurn') {
      expect(t.melds).toEqual([]);
      expect(t.discard).not.toBeNull();
    }
  });
});

describe('bot vs bot', () => {
  it('plays whole matches without a rejected move', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const random = seededRandom(seed);
      let s = startMatch(newLobby(['أ', 'ب']), random, 0);
      let turns = 0;
      while (s.phase !== 'ended' && turns < 4000) {
        if (s.phase === 'roundEnd') {
          s = dealRound(s, random, 0);
          continue;
        }
        const seat = s.turn;
        const intent = s.drawn ? botTurn(s, seat) : botDraw(s, seat);
        const r = applyIntent(s, seat, intent, random, 0);
        if (!r.ok) throw new Error(`seed ${seed}: ${intent.type} rejected: ${r.reason}`);
        s = r.state;
        turns++;
      }
      expect(s.phase).toBe('ended');
      expect(s.results).toHaveLength(HAND_RULES.rounds);
    }
  });
});
