import { describe, expect, it } from 'vitest';
import { lockAppGestures } from '../src/appFeel';

const touch = (fingers: number) => {
  const e = new Event('touchmove', { cancelable: true });
  Object.defineProperty(e, 'touches', { value: { length: fingers } });
  return e;
};

describe('app feel on iPhone', () => {
  it('blocks pinch zoom', () => {
    const doc = new EventTarget();
    lockAppGestures(doc, () => true);
    const g = new Event('gesturestart', { cancelable: true });
    doc.dispatchEvent(g);
    expect(g.defaultPrevented).toBe(true);
    const pinch = touch(2);
    doc.dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(true);
  });

  it('stops the screen from being pulled, but lets real scroll areas scroll', () => {
    const doc = new EventTarget();
    let scrollable = false;
    const off = lockAppGestures(doc, () => scrollable);
    const pull = touch(1);
    doc.dispatchEvent(pull);
    expect(pull.defaultPrevented).toBe(true);
    scrollable = true;
    const list = touch(1);
    doc.dispatchEvent(list);
    expect(list.defaultPrevented).toBe(false);
    off();
    scrollable = false;
    const after = touch(1);
    doc.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });
});

describe('followKeyboard', () => {
  it('lifts the app above an open keyboard and undoes the page slide', async () => {
    const { followKeyboard } = await import('../src/appFeel');
    const handlers: (() => void)[] = [];
    const vv = {
      height: 800,
      addEventListener: (_t: string, fn: () => void) => void handlers.push(fn),
      removeEventListener: () => {},
    };
    const scrolled: number[] = [];
    const win = {
      innerHeight: 800,
      visualViewport: vv,
      scrollTo: (_x: number, y: number) => void scrolled.push(y),
    };
    const props = new Map<string, string>();
    const classes = new Set<string>();
    const root = {
      style: { setProperty: (k: string, v: string) => void props.set(k, v) },
      classList: {
        toggle: (c: string, on: boolean) => void (on ? classes.add(c) : classes.delete(c)),
      },
    } as unknown as HTMLElement;
    followKeyboard(win, root, () => true);
    expect(props.get('--kb')).toBe('0px');
    vv.height = 460;
    handlers.forEach((h) => h());
    expect(props.get('--kb')).toBe('340px');
    expect(classes.has('kb-open')).toBe(true);
    expect(scrolled.length).toBeGreaterThan(0);
    vv.height = 760; // only the browser bar changed
    handlers.forEach((h) => h());
    expect(props.get('--kb')).toBe('0px');
    expect(classes.has('kb-open')).toBe(false);
  });
});
