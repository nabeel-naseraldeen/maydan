import { useEffect, useRef, useState } from 'preact/hooks';

function loadOrder(key: string): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : [];
  } catch {
    return [];
  }
}

/** Keep the player's own order for cards still held; new cards go at the end. */
export function arrange(order: number[], hand: number[]): number[] {
  const held = new Set(hand);
  const out = order.filter((c) => held.has(c));
  for (const c of hand) if (!out.includes(c)) out.push(c);
  return out;
}

/**
 * The player's hand strip: their own card order (kept per room), drag to
 * reorder, and taps told apart from a quick double tap.
 */
export function useHandStrip({
  storageKey,
  held,
  all,
  shown,
  remember,
  onDrop,
}: {
  /** Where the order is kept (one per room). */
  storageKey: string;
  /** The cards really in the hand. */
  held: number[];
  /** Every card the strip may show (the hand plus cards freed by a staged move); read when needed. */
  all: () => number[];
  /** The cards shown right now, in order; read when needed. */
  shown: () => number[];
  /** Tell the card motion where a dropped card was let go. */
  remember: (id: number, rect: DOMRect) => void;
  onDrop?: () => void;
}) {
  const [order, setOrder] = useState<number[]>(() => loadOrder(storageKey));
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(arrange(order, held)));
    } catch {
      // order is a convenience
    }
  }, [order, held]);

  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; el: HTMLElement; x0: number; y0: number; on: boolean } | null>(
    null,
  );
  const dragEnd = useRef(0);
  const lastTap = useRef({ id: -1, at: 0 });

  /** A tap on a card: null right after a drag, otherwise whether it was a quick second tap. */
  const tap = (c: number): 'single' | 'double' | null => {
    const now = Date.now();
    if (now - dragEnd.current < 300) return null;
    const double = lastTap.current.id === c && now - lastTap.current.at < 350;
    lastTap.current = double ? { id: -1, at: 0 } : { id: c, at: now };
    return double ? 'double' : 'single';
  };

  /** Where a card dropped at (x, y) goes in the hand, counting the others in order. */
  const dropIndex = (x: number, y: number, id: number): number => {
    const others = shown().filter((c) => c !== id);
    let best = others.length;
    let bestD = Infinity;
    others.forEach((c, i) => {
      const el = box.current?.querySelector<HTMLElement>(`[data-card="${c}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const d = Math.abs(r.top + r.height / 2 - y) * 2 + Math.abs(cx - x);
      if (d < bestD) {
        bestD = d;
        best = x > cx ? i + 1 : i;
      }
    });
    return best;
  };
  const onPointerDown = (e: PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (!el || e.button > 0) return;
    drag.current = { id: Number(el.dataset.card), el, x0: e.clientX, y0: e.clientY, on: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 8) return;
      d.on = true;
      d.el.classList.add('dragging');
      box.current?.setPointerCapture(e.pointerId);
    }
    d.el.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    dragEnd.current = Date.now();
    const rect = d.el.getBoundingClientRect();
    d.el.style.transform = '';
    d.el.classList.remove('dragging');
    const cur = shown().filter((c) => c !== d.id);
    cur.splice(dropIndex(e.clientX, e.clientY, d.id), 0, d.id);
    remember(d.id, rect); // glide from where it was let go
    setOrder(arrange(cur, arrange(order, all())));
    onDrop?.();
  };

  return {
    order,
    setOrder,
    tap,
    box,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}

/** Grid columns for one overlapped row: narrower than a card so the row always fits. */
export const rowColumns = (n: number) =>
  n > 1 ? `repeat(${n - 1}, minmax(0, var(--cw))) var(--cw)` : 'var(--cw)';
