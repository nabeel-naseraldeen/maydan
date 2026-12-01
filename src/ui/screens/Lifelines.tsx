import type { Lifelines, Seat } from '../../game';
import { t } from '../strings';
import type { GameView } from '../view';

const LABELS: Record<keyof Lifelines, string> = {
  removeTwo: t.removeTwo,
  double: t.double,
  timeCut: t.timeCut,
};

/** Buttons for the lifelines `seat` can use right now. */
export function LifelineBar({
  view,
  seat,
  avail,
}: {
  view: GameView;
  seat: Seat;
  avail: Lifelines;
}) {
  const kinds = (Object.keys(LABELS) as (keyof Lifelines)[]).filter((k) => avail[k]);
  if (kinds.length === 0) return null;
  return (
    <div class="lifelines" aria-label={t.lifelines}>
      {kinds.map((kind) => (
        <button
          key={kind}
          class="btn secondary small"
          onClick={() => view.send(seat, { type: 'useLifeline', kind })}
        >
          {LABELS[kind]}
        </button>
      ))}
    </div>
  );
}
