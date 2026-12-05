/** Can this element scroll in the direction of a vertical swipe? */
function scrollsY(el: Element): boolean {
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  const y = getComputedStyle(el).overflowY;
  return y === 'auto' || y === 'scroll';
}

/**
 * Make the web app feel like the installed APK on iPhone: no pinch zoom (Safari
 * ignores `user-scalable=no`), and no rubber-band pull of the whole screen; only
 * areas that really scroll still scroll. Double-tap zoom is turned off in CSS
 * (`touch-action: manipulation`) so quick double taps still reach the app.
 */
export function lockAppGestures(
  doc: EventTarget = document,
  canScroll: (target: EventTarget | null) => boolean = (t) => {
    for (let el = t instanceof Element ? t : null; el; el = el.parentElement) {
      if (scrollsY(el)) return true;
    }
    return false;
  },
): () => void {
  const stop = (e: Event) => e.preventDefault();
  const move = (e: Event) => {
    const touches = (e as TouchEvent).touches;
    // two fingers: a pinch; one finger outside a scrolling area: the page would bounce
    if ((touches && touches.length > 1) || !canScroll(e.target)) e.preventDefault();
  };
  const gestures = ['gesturestart', 'gesturechange', 'gestureend'] as const;
  gestures.forEach((n) => doc.addEventListener(n, stop, { passive: false }));
  doc.addEventListener('touchmove', move, { passive: false });
  return () => {
    gestures.forEach((n) => doc.removeEventListener(n, stop));
    doc.removeEventListener('touchmove', move);
  };
}

/** A keyboard taller than this is open (smaller changes are browser bars). */
const KEYBOARD_MIN = 120;

interface ViewportLike {
  height: number;
  addEventListener(type: 'resize' | 'scroll', fn: () => void): void;
  removeEventListener(type: 'resize' | 'scroll', fn: () => void): void;
}

/**
 * Keep the app above the on-screen keyboard. iPhone and Chrome on Android lay
 * the keyboard over the page without shrinking it, so the bottom of a game
 * (the last boxes, «ستوب!») would hide behind it. The keyboard's height goes
 * to `--kb` (the app ends that far above the bottom) and `kb-open` is set on
 * the root while it is open.
 */
export function followKeyboard(
  win: {
    innerHeight: number;
    visualViewport?: ViewportLike | null;
    scrollTo(x: number, y: number): void;
  } = window,
  root: HTMLElement = document.documentElement,
  /** Only while typing in a game; menus keep the browser's own behaviour. */
  applies: () => boolean = () => !!document.activeElement?.closest('.screen.game'),
): () => void {
  const vv = win.visualViewport;
  if (!vv) return () => {};
  const update = () => {
    const kb = Math.max(0, Math.round(win.innerHeight - vv.height));
    const open = kb > KEYBOARD_MIN && applies();
    root.style.setProperty('--kb', open ? `${kb}px` : '0px');
    root.classList.toggle('kb-open', open);
    // iPhone also slides the page up behind the keyboard: the app is pinned, so undo it
    if (open) win.scrollTo(0, 0);
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
  return () => {
    vv.removeEventListener('resize', update);
    vv.removeEventListener('scroll', update);
  };
}
