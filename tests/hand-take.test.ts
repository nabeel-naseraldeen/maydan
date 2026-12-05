import { describe, expect, it } from 'vitest';
import { buildMeld, canUseDiscard, type CardId, type Meld } from '../src/hand';
import { voiceSlot, VOICE_SPACING_MS } from '../src/ui/sound';
import { blockClipboard } from '../src/noCopy';

const SUIT: Record<string, number> = { S: 0, H: 1, D: 2, C: 3 };
const RANK: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
const c = (code: string): CardId => {
  const r = RANK[code.slice(0, -1)] ?? Number(code.slice(0, -1));
  return SUIT[code.slice(-1)] * 13 + (r - 1);
};
const cs = (s: string) => s.split(' ').map(c);
const meld = (s: string): Meld => ({ id: 1, owner: 1, ...buildMeld(cs(s))! });

describe('taking the ground card', () => {
  it('is refused before opening when it cannot reach the opening points', () => {
    expect(canUseDiscard(cs('KS KH QS QH 5C'), c('KD'), [], false)).toBe(false);
  });

  it('is allowed before opening when a meld with it reaches 51', () => {
    expect(canUseDiscard(cs('KS KH QS QH QD JS JH JD 2C'), c('KD'), [], false)).toBe(true);
  });

  it('is refused when the card is not part of the opening', () => {
    expect(canUseDiscard(cs('KS KH KD QS QH QD JS JH JD'), c('2C'), [], false)).toBe(false);
  });

  it('after opening: allowed into a new meld or onto the table only', () => {
    const table = [meld('5H 6H 7H')];
    expect(canUseDiscard(cs('2C 7D'), c('8H'), table, true)).toBe(true);
    expect(canUseDiscard(cs('9S 9D 3C'), c('9C'), table, true)).toBe(true);
    expect(canUseDiscard(cs('2C 7D'), c('9S'), table, true)).toBe(false);
    expect(canUseDiscard(cs('2C 7D'), null, table, true)).toBe(false);
  });
});

describe('voice spacing', () => {
  it('plays voices 2.5 s apart and drops a long backlog', () => {
    const t0 = 1e13;
    expect(voiceSlot(t0)).toBe(0);
    expect(voiceSlot(t0)).toBe(VOICE_SPACING_MS);
    expect(voiceSlot(t0)).toBe(VOICE_SPACING_MS * 2);
    expect(voiceSlot(t0)).toBe(-1);
    expect(voiceSlot(t0 + VOICE_SPACING_MS * 3)).toBe(0);
  });
});

describe('copy and paste', () => {
  it('cancels copy, paste and the long-press menu', () => {
    const doc = new EventTarget();
    const off = blockClipboard(doc);
    for (const type of ['copy', 'paste', 'cut', 'contextmenu']) {
      const e = new Event(type, { cancelable: true, bubbles: true });
      doc.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(true);
    }
    off();
    const e = new Event('paste', { cancelable: true, bubbles: true });
    doc.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });
});
