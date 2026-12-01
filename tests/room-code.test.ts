import { describe, expect, it } from 'vitest';
import { CODE_ALPHABET, createWithUniqueCode, generateCode, normalizeCode } from '../src/net/code';
import { seededRandom } from '../src/content/rng';

describe('room codes', () => {
  it('uses 4 characters without look-alikes', () => {
    const rand = seededRandom(9);
    for (let i = 0; i < 500; i++) {
      const code = generateCode(rand);
      expect(code).toMatch(/^[A-Z2-9]{4}$/);
      expect(code).not.toMatch(/[01OIL]/);
    }
    expect(CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });

  it('accepts codes case-insensitively and rejects invalid ones', () => {
    expect(normalizeCode('k7qx')).toBe('K7QX');
    expect(normalizeCode(' K7 QX ')).toBe('K7QX');
    expect(normalizeCode('K0QX')).toBeNull();
    expect(normalizeCode('KQX')).toBeNull();
    expect(normalizeCode('KLQX')).toBeNull();
  });

  it('retries until a free code is found', async () => {
    const taken = new Set<string>();
    const rand = seededRandom(1);
    const first = generateCode(seededRandom(1));
    taken.add(first);
    const code = await createWithUniqueCode(async (c) => !taken.has(c), rand);
    expect(code).not.toBe(first);
  });

  it('gives up after repeated collisions', async () => {
    await expect(createWithUniqueCode(async () => false, Math.random, 3)).rejects.toThrow();
  });
});
