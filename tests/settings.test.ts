import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSettings } from '../src/ui/settings';

describe('settings', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('loads settings saved by an older version that only knew quiz and Hand', () => {
    store.set('maydan.settings', JSON.stringify({ digits: 'western', name: 'هدى', game: 'hand' }));
    expect(loadSettings()).toMatchObject({ digits: 'western', name: 'هدى', game: 'hand' });
    store.set('maydan.settings', JSON.stringify({ name: 'هدى' }));
    expect(loadSettings().game).toBe('quiz');
  });

  it('remembers U and ignores games it does not know', () => {
    store.set('maydan.settings', JSON.stringify({ game: 'u' }));
    expect(loadSettings().game).toBe('u');
    store.set('maydan.settings', JSON.stringify({ game: 'future' }));
    expect(loadSettings().game).toBe('quiz');
  });

  it('remembers the U match length, 3 rounds by default', () => {
    expect(loadSettings().uRounds).toBe(3);
    store.set('maydan.settings', JSON.stringify({ uRounds: 0 }));
    expect(loadSettings().uRounds).toBe(0);
    store.set('maydan.settings', JSON.stringify({ uRounds: 4 }));
    expect(loadSettings().uRounds).toBe(0);
  });
});
