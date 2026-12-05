/** Shapes that drift up behind the menus: suits, cards and question marks. */
const ITEMS: {
  glyph: string;
  x: number;
  size: number;
  dur: number;
  delay: number;
  spin: number;
}[] = [
  { glyph: '♠', x: 6, size: 46, dur: 26, delay: -3, spin: 40 },
  { glyph: 'card', x: 18, size: 54, dur: 32, delay: -18, spin: -30 },
  { glyph: '؟', x: 31, size: 40, dur: 24, delay: -9, spin: 25 },
  { glyph: '♥', x: 44, size: 38, dur: 29, delay: -22, spin: -45 },
  { glyph: 'card', x: 57, size: 46, dur: 35, delay: -6, spin: 35 },
  { glyph: '♦', x: 69, size: 42, dur: 27, delay: -14, spin: 30 },
  { glyph: '؟', x: 80, size: 50, dur: 31, delay: -26, spin: -20 },
  { glyph: '♣', x: 91, size: 40, dur: 25, delay: -11, spin: -35 },
];

/** The living background of the menus: slow, faint, and never in the way. */
export function Backdrop() {
  return (
    <div class="backdrop" aria-hidden="true">
      {ITEMS.map((it, i) => (
        <span
          key={i}
          class={`drift ${it.glyph === 'card' ? 'drift-card' : ''}`}
          style={{
            insetInlineStart: `${it.x}%`,
            fontSize: `${it.size}px`,
            animationDuration: `${it.dur}s`,
            animationDelay: `${it.delay}s`,
            '--spin': `${it.spin}deg`,
          }}
        >
          {it.glyph === 'card' ? '' : it.glyph}
        </span>
      ))}
    </div>
  );
}
