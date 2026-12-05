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
