import { beforeEach, describe, expect, it } from 'vitest';
import { formatNumber, localizeDigits } from '../src/ui/digits';
import { loadSettings, saveSettings } from '../src/ui/settings';

describe('digit formatting', () => {
  it('uses Arabic-Indic digits by default style', () => {
    expect([200, 400, 600].map((n) => formatNumber(n, 'arabic'))).toEqual(['٢٠٠', '٤٠٠', '٦٠٠']);
    expect(formatNumber(3400, 'arabic')).toBe('٣٤٠٠');
  });

  it('uses Western digits when chosen', () => {
    expect([200, 400, 600].map((n) => formatNumber(n, 'western'))).toEqual(['200', '400', '600']);
  });

  it('localizes digits inside text both ways', () => {
    expect(localizeDigits('عام 1914', 'arabic')).toBe('عام ١٩١٤');
    expect(localizeDigits('3.05 أمتار', 'arabic')).toBe('٣٫٠٥ أمتار');
    expect(localizeDigits('عام ١٩١٤', 'western')).toBe('عام 1914');
  });
});

describe('settings', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    };
  });

  it('defaults to Arabic-Indic digits', () => {
    expect(loadSettings().digits).toBe('arabic');
  });

  it('remembers the Western choice', () => {
    saveSettings({ ...loadSettings(), digits: 'western' });
    expect(loadSettings().digits).toBe('western');
  });
});
