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
