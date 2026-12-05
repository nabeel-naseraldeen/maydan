import { useDigits } from '../../view';
import {
  isJoker,
  isRed,
  RANK_LABEL,
  rankOf,
  suitOf,
  SUIT_SYMBOL,
  type CardId,
  type Stand,
} from '../../../hand';

/** A playing card drawn in Maydan's style: rank, suit, red or dark; jokers stand out. */
export function Card({
  id,
  as,
  selected,
  onClick,
  small,
  hint,
}: {
  id: CardId;
  /** What a joker on the table stands for. */
  as?: Stand;
  selected?: boolean;
  onClick?: () => void;
  small?: boolean;
  /** Part of a meld the player could lay (group number, for its colour). */
  hint?: number;
}) {
  const joker = isJoker(id);
  const suit = joker ? null : suitOf(id);
  const label = joker
    ? `جوكر${as ? ` بدل ${RANK_LABEL[as.rank]}${SUIT_SYMBOL[as.suit]}` : ''}`
    : `${RANK_LABEL[rankOf(id)]}${SUIT_SYMBOL[suit!]}`;
  const cls = [
    'pcard',
    joker ? 'joker' : isRed(suit!) ? 'red' : 'dark',
    selected ? 'selected' : '',
    small ? 'small' : '',
    hint !== undefined ? `hint g${hint % 3}` : '',
  ].join(' ');
  const face = joker ? (
    <>
      <span class="pc-joker-word" aria-hidden="true">
        JOKER
      </span>
      <img
        class="pc-jester"
        src={`${import.meta.env.BASE_URL}cards/joker.webp`}
        alt=""
        draggable={false}
      />
      {as && (
        <span class={`pc-as ${isRed(as.suit) ? 'red' : ''}`}>
          {RANK_LABEL[as.rank]}
          {SUIT_SYMBOL[as.suit]}
        </span>
      )}
    </>
  ) : (
    <>
      <span class="pc-rank">{RANK_LABEL[rankOf(id)]}</span>
      <span class="pc-suit">{SUIT_SYMBOL[suit!]}</span>
      {!small && (
        <span class="pc-pip" aria-hidden="true">
          {SUIT_SYMBOL[suit!]}
        </span>
      )}
    </>
  );
  if (!onClick) {
    return (
      <span class={cls} role="img" aria-label={label} data-card={id}>
        {face}
      </span>
    );
  }
  return (
    <button
      class={cls}
      onClick={onClick}
      aria-pressed={!!selected}
      aria-label={label}
      data-card={id}
    >
      {face}
    </button>
  );
}

/** The back of a card (stock, opponent's hand). */
export function CardBack({ small }: { small?: boolean }) {
  return <span class={`pcard back ${small ? 'small' : ''}`} aria-hidden="true" />;
}

/** A score that may be negative, kept left-to-right so the minus sign stays in front. */
export function Points({ n }: { n: number }) {
  const { num } = useDigits();
  return <bdi dir="ltr">{n < 0 ? `−${num(-n)}` : num(n)}</bdi>;
}
