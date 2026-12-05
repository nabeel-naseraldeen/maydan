import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';

/** A card whose copy is still flying: keep the place it is heading to. */
const moving = (el: HTMLElement) => el.style.visibility === 'hidden';

/**
 * Animate a copy of the card in a fixed layer above everything, so scrolling
 * areas cannot clip it; the real card stays hidden until the copy lands.
 */
function fly(
  root: HTMLElement,
  card: HTMLElement,
  to: DOMRect,
  dx: number,
  dy: number,
  scale: number,
  tilt: number,
  delay: number,
) {
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.classList.remove('selected');
  ghost.removeAttribute('data-card');
  ghost.setAttribute('aria-hidden', 'true');
  const cw = getComputedStyle(card).getPropertyValue('--cw');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
    margin: '0',
    zIndex: '60',
    pointerEvents: 'none',
  });
  if (cw) ghost.style.setProperty('--cw', cw);
  root.appendChild(ghost);
  card.style.visibility = 'hidden';
  const anim = ghost.animate(
    [
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale}) rotate(${tilt}deg)` },
      { transform: 'translate3d(0, 0, 0)' },
    ],
    { duration: 340, delay, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' },
  );
  const done = () => {
    ghost.remove();
    card.style.visibility = '';
  };
  anim.onfinish = done;
  anim.oncancel = done;
}

/**
 * Card motion by FLIP: every card on screen carries `data-card="<id>"`.
 * After each render, a card that moved glides from where it was; a card that
 * just appeared flies in from where it came from (`origin`, e.g. the stock or
 * the opponent's hand). Uses the Web Animations API; skipped when the player
 * prefers reduced motion.
 */
export function useCardMotion(
  root: { current: HTMLElement | null },
  /** Where a new card comes from (a selector), or null to just appear; `first` on the first render. */
  origin: (id: number, first: boolean) => string | null,
  /** Re-run only when the cards' places may have changed (not on every render). */
  deps: unknown[],
): { remember: (id: number, rect: DOMRect) => void } {
  const rects = useRef(new Map<number, DOMRect>());
  // scrolling the table moves cards without a move: re-measure so they do not glide
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      el.querySelectorAll<HTMLElement>('[data-card]').forEach((c) => {
        if (!moving(c)) rects.current.set(Number(c.dataset.card), c.getBoundingClientRect());
      });
    };
    el.addEventListener('scroll', measure, { capture: true, passive: true });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure, { capture: true });
      window.removeEventListener('resize', measure);
    };
  }, []);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<number, DOMRect>();
    const cards = el.querySelectorAll<HTMLElement>('[data-card]');
    let spawned = 0;
    const first = rects.current.size === 0;
    cards.forEach((card) => {
      const id = Number(card.dataset.card);
      if (moving(card)) {
        // keep where it is heading (measured when it started)
        const target = rects.current.get(id);
        if (target) next.set(id, target);
        return;
      }
      const now = card.getBoundingClientRect();
      next.set(id, now);
      if (reduce || typeof card.animate !== 'function') return;
      let from = rects.current.get(id);
      let delay = 0;
      if (!from) {
        const src = origin(id, first);
        const at = src ? el.querySelector<HTMLElement>(src) : null;
        if (!at) return;
        from = at.getBoundingClientRect();
        delay = Math.min(spawned++, 15) * 45; // a dealt hand arrives card by card
      }
      const dx = from.left + from.width / 2 - (now.left + now.width / 2);
      const dy = from.top + from.height / 2 - (now.top + now.height / 2);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const scale = from.width && now.width ? from.width / now.width : 1;
      // a small tilt that settles, like a card sliding across felt
      const tilt = Math.max(-14, Math.min(14, dx / 25));
      fly(el, card, now, dx, dy, scale, tilt, delay);
    });
    rects.current = next;
  }, deps);
  return { remember: (id, rect) => rects.current.set(id, rect) };
}
