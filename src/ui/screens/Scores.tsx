import { currentStreak, type GameState, type Seat } from '../../game';
import { STREAK_MIN } from '../sound';
import { t } from '../strings';
import { seatName, useCountUp, useDigits, type GameView } from '../view';

const MARKS: { key: 'removeTwo' | 'double' | 'timeCut'; label: string }[] = [
  { key: 'removeTwo', label: t.removeTwo },
  { key: 'double', label: t.double },
  { key: 'timeCut', label: t.timeCut },
];

function ScoreCard({ state, seat, view }: { state: GameState; seat: Seat; view: GameView }) {
  const { num } = useDigits();
  const onTurn = state.phase !== 'categories' && state.phase !== 'ended' && state.turn === seat;
  const opponent = view.mode === 'online' && !view.mySeats.includes(seat);
  const shown = useCountUp(state.scores[seat]);
  const streak = currentStreak(state, seat);
  return (
    <div
      class={`score p${seat} ${onTurn ? 'on-turn' : ''}`}
      aria-current={onTurn ? 'true' : undefined}
    >
      {view.reactions?.shown[seat] && (
        <span key={view.reactions.shown[seat]!.id} class="reaction-bubble" aria-live="polite">
          {view.reactions.shown[seat]!.emoji}
        </span>
      )}
      <div class="name">
        <span class="dot" />
        {seatName(state, seat)}
        {view.mySeats.length === 1 && view.mySeats[0] === seat ? ' (أنت)' : ''}
      </div>
      <div
        key={state.scores[seat]}
        class="value bump"
        aria-label={`${num(state.scores[seat])} ${t.points}`}
      >
        {num(shown)}
      </div>
      {streak >= STREAK_MIN && (
        <div class="streak" aria-label={t.streak(num(streak))}>
          <span class="flame" aria-hidden="true">
            🔥
          </span>
          {num(streak)}
        </div>
      )}
      <div class="lifeline-marks" aria-label={t.lifelines}>
        {MARKS.map((m) => (
          <span key={m.key} class={state.used[seat][m.key] ? 'used' : ''}>
            {m.label}
          </span>
        ))}
      </div>
      {opponent && view.online && (
        <small class="muted">
          {view.online.opponentConnected ? t.opponentOnline : t.opponentOffline}
        </small>
      )}
    </div>
  );
}

export function Scores({ view }: { view: GameView }) {
  return (
    <div class="scores">
      <ScoreCard state={view.state} seat={0} view={view} />
      <ScoreCard state={view.state} seat={1} view={view} />
    </div>
  );
}
