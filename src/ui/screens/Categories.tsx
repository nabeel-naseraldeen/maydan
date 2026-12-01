import { pickingSeat } from '../../game';
import { t } from '../strings';
import { seatName, useCategory, type GameView } from '../view';

export function Categories({ view }: { view: GameView }) {
  const { state } = view;
  const category = useCategory();
  const seat = pickingSeat(state);
  const mine = view.mySeats.includes(seat);
  const building = state.phase === 'building';
  return (
    <>
      <h2>{t.pickTitle}</h2>
      <div class="banner" role="status">
        {building
          ? t.buildingBoard
          : mine
            ? t.pickPrompt(seatName(state, seat))
            : t.waitPick(seatName(state, seat))}
      </div>
      <div class="cat-grid">
        {state.available.map((id) => {
          const idx = state.picks.indexOf(id);
          const c = category(id);
          return (
            <button
              key={id}
              class={`cat ${idx >= 0 ? `taken p${idx % 2}` : ''}`}
              disabled={building || !mine || idx >= 0}
              aria-pressed={idx >= 0}
              onClick={() => view.send(seat, { type: 'pickCategory', categoryId: id })}
            >
              <span class="icon" aria-hidden="true">
                {c.icon}
              </span>
              {c.name}
            </button>
          );
        })}
      </div>
    </>
  );
}
