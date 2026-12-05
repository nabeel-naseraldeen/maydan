import { describe, expect, it } from 'vitest';
import { greetingsFor } from '../src/ui/screens/Greeting';
import { t } from '../src/ui/strings';

describe('أبو ميدان greeting', () => {
  it('fits the time of day', () => {
    expect(greetingsFor(8)).toBe(t.greetMorning);
    expect(greetingsFor(14)).toBe(t.greetDay);
    expect(greetingsFor(19)).toBe(t.greetEvening);
    expect(greetingsFor(23)).toBe(t.greetNight);
    expect(greetingsFor(3)).toBe(t.greetNight);
  });

  it('uses the name when there is one', () => {
    for (const set of [t.greetMorning, t.greetDay, t.greetEvening, t.greetNight]) {
      for (const line of set) {
        expect(line('نبيل')).toContain('نبيل');
        expect(line('')).not.toContain('  ');
      }
    }
  });
});
