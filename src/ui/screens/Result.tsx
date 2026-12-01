import { outcome } from '../../game';
import { t } from '../strings';
import { seatName, useDigits, type GameView } from '../view';

export function Result({ view, onHome }: { view: GameView; onHome: () => void }) {
  const { state } = view;
  const { num } = useDigits();
  const res = outcome(state);
  return (
    <>
      {res.kind === 'win' && <Confetti />}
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
    </>
  );
}

const COLORS = ['#e8b64c', '#2bb3a3', '#f0794a', '#ffffff'];

function Confetti() {
  return (
    <div class="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          style={{
            insetInlineStart: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 7) * 0.15}s`,
            animationDuration: `${2.2 + (i % 5) * 0.3}s`,
          }}
        />
      ))}
    </div>
  );
}
