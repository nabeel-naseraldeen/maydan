import { currentStreak, loadoutOf, type GameState, type Seat } from '../../game';
import { LIFELINE_INFO } from './Lifelines';
import { STREAK_MIN } from '../sound';
import { t } from '../strings';
import { voiceLine } from '../../session/voiceLines';
import { seatName, useCountUp, useDigits, type GameView } from '../view';

/** The floating bubble for an emoji reaction or a voice line (emoji plus its words). */
function ReactionBubble({ reaction }: { reaction: string }) {
  const line = voiceLine(reaction);
  return (
    <span class={`reaction-bubble ${line ? 'voice' : ''}`} aria-live="polite">
      {line ? line.emoji : reaction}
      {line && <span class="voice-text">{line.text}</span>}
    </span>
  );
}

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
        <ReactionBubble
          key={view.reactions.shown[seat]!.id}
          reaction={view.reactions.shown[seat]!.emoji}
        />
      )}
      <div class="score-top">
        <span class="name">
          <span class="dot" />
          {seatName(state, seat)}
          {view.mySeats.length === 1 && view.mySeats[0] === seat ? ' (أنت)' : ''}
        </span>
        {opponent && view.online && (
          <span
            class={`conn ${view.online.opponentConnected ? 'on' : 'off'}`}
            title={view.online.opponentConnected ? t.opponentOnline : t.opponentOffline}
            aria-label={view.online.opponentConnected ? t.opponentOnline : t.opponentOffline}
          />
        )}
        {streak >= STREAK_MIN && (
          <span class="streak" aria-label={t.streak(num(streak))}>
            <span class="flame" aria-hidden="true">
              🔥
            </span>
            {num(streak)}
          </span>
        )}
      </div>
      <div class="score-bottom">
        <span
          key={state.scores[seat]}
          class="value bump"
          aria-label={`${num(state.scores[seat])} ${t.points}`}
        >
          {num(shown)}
        </span>
        <span class="lifeline-marks" aria-label={t.lifelines}>
          {(state.phase === 'loadout' ? [] : loadoutOf(state, seat)).map((k) => (
            <span
              key={k}
              class={state.used[seat][k] ? 'used' : ''}
              title={LIFELINE_INFO[k].name}
              aria-label={LIFELINE_INFO[k].name}
            >
              {LIFELINE_INFO[k].icon}
            </span>
          ))}
        </span>
      </div>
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
