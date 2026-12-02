import { afterEach, describe, expect, it, vi } from 'vitest';
import { canVibrate, hapticFor, vibrate } from '../src/ui/haptics';

describe('haptics', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('vibrates in a browser that supports it', async () => {
    const vib = vi.fn(() => true);
    vi.stubGlobal('navigator', { userAgent: 'Android Chrome', maxTouchPoints: 5, vibrate: vib });
    expect(canVibrate()).toBe(true);
    await vibrate('wrong');
    expect(vib).toHaveBeenCalledWith([60, 40, 60]);
  });

  it('is unavailable in iPhone browsers and where there is no API', async () => {
    vi.stubGlobal('navigator', { userAgent: 'iPhone Safari', maxTouchPoints: 5, vibrate: vi.fn() });
    expect(canVibrate()).toBe(false);
    vi.stubGlobal('navigator', { userAgent: 'Desktop Firefox', maxTouchPoints: 0 });
    expect(canVibrate()).toBe(false);
    // desktop Chrome exposes the API but cannot vibrate
    vi.stubGlobal('navigator', {
      userAgent: 'Desktop Chrome',
      maxTouchPoints: 0,
      vibrate: vi.fn(),
    });
    expect(canVibrate()).toBe(false);
    await vibrate('win'); // does not throw
  });

  it('follows only this device’s own outcomes', () => {
    // I (seat 1) scored
    expect(hapticFor(['correct'], 1, [1], [1], false)).toBe('correct');
    // opponent scored after I answered wrong (a steal)
    expect(hapticFor(['correct'], 0, [1, 0], [1], false)).toBe('wrong');
    // opponent answered alone: no vibration for me
    expect(hapticFor(['correct'], 0, [0], [1], false)).toBeNull();
    expect(hapticFor(['wrong'], null, [1], [1], false)).toBe('wrong');
    expect(hapticFor(['golden'], undefined, [], [1], false)).toBe('golden');
    expect(hapticFor(['correct', 'end'], 1, [1], [1], true)).toBe('win');
  });
});
