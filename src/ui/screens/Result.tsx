import { outcome } from '../../game';
import { t } from '../strings';
import { seatName, useDigits, type GameView } from '../view';

export function Result({ view, onHome }: { view: GameView; onHome: () => void }) {
  const { state } = view;
  const { num } = useDigits();
  const res = outcome(state);
  return (
    <div class="stack" style={{ marginInline: 'auto', textAlign: 'center' }}>
      <h1 class="result-title" aria-live="polite">
        {res.kind === 'draw' ? t.draw : t.winner(seatName(state, res.winner))}
      </h1>
      <p class="display" style={{ fontSize: '24px' }}>
        {seatName(state, 0)} {num(state.scores[0])} - {num(state.scores[1])} {seatName(state, 1)}
      </p>
      <button class="btn" onClick={() => view.send(view.mySeats[0], { type: 'rematch' })}>
        {t.rematch}
      </button>
      <button class="btn secondary" onClick={onHome}>
        {t.home}
      </button>
    </div>
  );
}
