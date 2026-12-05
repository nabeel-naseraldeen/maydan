import { U_ROUND_CHOICES } from '../../../u';
import { t } from '../../strings';
import { useDigits } from '../../view';

/** Choose how long a U match is: a number of rounds, or first to 500. */
export function URoundsDialog({
  current,
  onPick,
  onCancel,
}: {
  current: number;
  onPick: (rounds: number) => void;
  onCancel: () => void;
}) {
  const { num } = useDigits();
  return (
    <div class="overlay" role="dialog" aria-modal="true" aria-label={t.uRoundsTitle}>
      <div class="u-sheet-card">
        <h2>{t.uRoundsTitle}</h2>
        <div class="u-rounds">
          {U_ROUND_CHOICES.map((n) => (
            <button
              key={n}
              class={`u-round ${n === 0 ? 'wide' : ''}`}
              aria-pressed={n === current}
              onClick={() => onPick(n)}
            >
              {t.uRoundsLabel(n, num)}
            </button>
          ))}
        </div>
        <small class="muted">{current ? t.uRoundsHint : t.uTargetHint}</small>
        <button class="btn secondary" onClick={onCancel}>
          {t.uCancel}
        </button>
      </div>
    </div>
  );
}
