import { describe, expect, it } from 'vitest';
import { newULobby, startUMatch, uViewFor, type UEvent, type UView } from '../src/u';
import { uSoundEvents } from '../src/ui/uSound';
import { seededRandom } from '../src/content/rng';

const base = (): UView => uViewFor(startUMatch(newULobby(['a', 'b']), seededRandom(2), 0), 0);
const after = (v: UView, event: UEvent, patch: Partial<UView> = {}): UView => ({
  ...v,
  ...patch,
  event,
  seq: v.seq + 1,
});

describe('U sounds', () => {
  it('plays the shuffle and the deal on the first view of a match', () => {
    const v = base();
    const s = uSoundEvents(null, v);
    expect(s.slice(0, 2)).toEqual(['cardShuffle', 'cardDeal']);
  });

  it('plays a heavy hit when a +2 or +4 lands on me, not when I play it', () => {
    const v = { ...base(), turn: 1 as const };
    expect(
      uSoundEvents(v, after(v, { kind: 'play', seat: 1, card: 104, colour: 0, hit: 4 })),
    ).toContain('uHit');
    const mine = { ...base(), turn: 0 as const };
    expect(
      uSoundEvents(mine, after(mine, { kind: 'play', seat: 0, card: 23, colour: 0, hit: 2 })),
    ).not.toContain('uHit');
  });

  it('calls «واحدة!» with the voice clip, whoever calls it', () => {
    const v = base();
    expect(uSoundEvents(v, after(v, { kind: 'call', seat: 1 }))).toContain('uCall');
    expect(uSoundEvents(v, after(v, { kind: 'call', seat: 0 }))).toContain('uCall');
  });

  it('marks being caught and the round result', () => {
    const v = base();
    expect(uSoundEvents(v, after(v, { kind: 'catch', seat: 1, target: 0 }))).toContain('uHit');
    const end = after(
      v,
      { kind: 'roundEnd', result: { winner: 0, points: 30, left: [[], [5]] } },
      { phase: 'roundEnd' },
    );
    expect(uSoundEvents(v, end)).toEqual(['roundWin']);
  });

  it('plays nothing for the same event twice', () => {
    const v = base();
    expect(uSoundEvents(v, { ...v })).toEqual([]);
  });
});
