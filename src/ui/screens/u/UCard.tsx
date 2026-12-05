import { colourOf, kindOf, numberOf, type UCardId, type UColour } from '../../../u';
import { t } from '../../strings';
import { useDigits } from '../../view';

/** A glyph per colour, so the colours can be told apart without seeing colour. */
export const COLOUR_GLYPH: Record<UColour, string> = { 0: '●', 1: '▲', 2: '■', 3: '◆' };

const GRID: UColour[] = [0, 1, 2, 3, 0, 1, 2, 3, 0];

function SkipIcon() {
  return (
    <svg class="uc-icon" viewBox="0 0 58 58" aria-hidden="true">
      <circle cx="29" cy="29" r="22" fill="none" stroke="currentColor" stroke-width="7" />
      <path d="M14 44 44 14" stroke="currentColor" stroke-width="7" stroke-linecap="round" />
    </svg>
  );
}

function ReverseIcon() {
  return (
    <svg class="uc-icon" viewBox="0 0 62 58" aria-hidden="true">
      <path
        d="M10 20h36M36 9l12 11-12 11M52 38H16M26 27 14 38l12 11"
        fill="none"
        stroke="currentColor"
        stroke-width="7"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

/** The spoken name of a card, for screen readers and the colour label. */
export function uCardLabel(id: UCardId, num: (n: number) => string): string {
  const k = kindOf(id);
  const col = colourOf(id);
  const colour = col === null ? '' : ` ${t.uColours[col]}`;
  switch (k) {
    case 'number':
      return `${num(numberOf(id)!)}${colour}`;
    case 'skip':
      return `${t.uSkip}${colour}`;
    case 'reverse':
      return `${t.uReverse}${colour}`;
    case 'draw2':
      return `+${num(2)}${colour}`;
    case 'wild':
      return t.uWild;
    case 'wild4':
      return t.uWild4;
  }
}

/** A U card drawn in Maydan's colours: a ring in the middle, corner marks and a colour glyph. */
export function UCard({
  id,
  onClick,
  playable,
  dim,
  small,
}: {
  id: UCardId;
  onClick?: () => void;
  /** It can be played now (raised a little). */
  playable?: boolean;
  /** It cannot be played now. */
  dim?: boolean;
  small?: boolean;
}) {
  const { num } = useDigits();
  const k = kindOf(id);
  const col = colourOf(id);
  const n = numberOf(id);
  // 6 and 9 look alike upside down: underline them
  const mark = (s: string) => (n === 6 || n === 9 ? <u>{s}</u> : s);
  let corner: preact.ComponentChildren;
  let mid: preact.ComponentChildren;
  switch (k) {
    case 'number':
      corner = mark(num(n!));
      mid = <span class="uc-big">{mark(num(n!))}</span>;
      break;
    case 'skip':
      corner = <SkipIcon />;
      mid = <SkipIcon />;
      break;
    case 'reverse':
      corner = <ReverseIcon />;
      mid = <ReverseIcon />;
      break;
    case 'draw2':
      corner = `+${num(2)}`;
      mid = <span class="uc-big plus">+{num(2)}</span>;
      break;
    default:
      corner = k === 'wild4' ? `+${num(4)}` : '★';
      mid = (
        <span class="uc-grid">
          {GRID.map((c, i) =>
            k === 'wild4' && i === 4 ? (
              <i key={i} class="uc-sq c1 four">
                +{num(4)}
              </i>
            ) : (
              <i key={i} class={`uc-sq c${c}`} />
            ),
          )}
        </span>
      );
  }
  const cls = [
    'pcard',
    'ucard',
    col === null ? 'wild' : `c${col}`,
    playable ? 'playable' : '',
    dim ? 'dim' : '',
    small ? 'small' : '',
  ].join(' ');
  const face = (
    <span class="uc-in" dir="ltr">
      <span class="uc-cn tl">{corner}</span>
      {col !== null && (
        <span class="uc-glyph" aria-hidden="true">
          {COLOUR_GLYPH[col]}
        </span>
      )}
      <span class={`uc-mid ${col === null ? 'wild' : ''}`}>{mid}</span>
      <span class="uc-cn br">{corner}</span>
    </span>
  );
  const label = uCardLabel(id, num);
  if (!onClick) {
    return (
      <span class={cls} role="img" aria-label={label} data-card={id}>
        {face}
      </span>
    );
  }
  return (
    <button class={cls} onClick={onClick} aria-label={label} data-card={id}>
      {face}
    </button>
  );
}

/** The back of a U card: navy with a gold «U». */
export function UCardBack({ small }: { small?: boolean }) {
  return (
    <span class={`pcard ucard uback ${small ? 'small' : ''}`} aria-hidden="true">
      <span class="uc-in">
        <span class="uc-mid">
          <span class="uc-big">U</span>
        </span>
      </span>
    </span>
  );
}
