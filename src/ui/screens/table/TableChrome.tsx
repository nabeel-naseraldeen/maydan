import type { ComponentChildren } from 'preact';
import type { Seat } from '../../../game';
import type { ShownReaction } from '../../view';
import { t } from '../../strings';
import { useDigits } from '../../view';
import { ReactionBubble } from '../ReactionBar';
import { Avatar, type TurnClock } from './Avatar';
import { Points } from './Points';

/** The top bar of a card table: leave (with confirmation), the scores, the room code. */
export function TableTop({
  onLeave,
  round,
  names,
  totals,
  code,
}: {
  onLeave: () => void;
  round: string;
  names: [string, string];
  totals: [number, number];
  /** Shown for online rooms only. */
  code: string | null;
}) {
  return (
    <div class="hand-top">
      <button class="hand-icon-btn" onClick={onLeave} aria-label={t.leave}>
        ✕
      </button>
      <div class="hand-score" aria-label={t.handTotal}>
        <span class="hand-score-round">{round}</span>
        {([0, 1] as Seat[]).map((s) => (
          <span key={s} class="hand-score-row">
            <span class={`p-dot p${s}`} />
            <span class="hand-score-name">{names[s]}</span>
            <b>
              <Points n={totals[s]} />
            </b>
          </span>
        ))}
      </div>
      {code && <span class="latin muted hand-code">{code}</span>}
    </div>
  );
}

/** The opponent's side: their fanned card backs and their seat with avatar and clock. */
export function OppSeat({
  name,
  seat,
  count,
  robot,
  clock,
  reaction,
  back,
  extra,
}: {
  name: string;
  seat: Seat;
  count: number;
  robot: boolean;
  clock: TurnClock | null;
  reaction: ShownReaction | null;
  /** One card back for the fan. */
  back: ComponentChildren;
  /** Extra text after the name (opened, «واحدة!»). */
  extra?: ComponentChildren;
}) {
  const { num } = useDigits();
  const fan = Math.min(count, 15);
  return (
    <div class="hand-opp">
      <div class="hand-fan" data-pile="opp" aria-label={t.handCards(num(count))}>
        {Array.from({ length: fan }, (_, i) => (
          <span
            key={i}
            class="fan-card"
            style={{ transform: `rotate(${(i - (fan - 1) / 2) * 6}deg)` }}
          >
            {back}
          </span>
        ))}
        <span class="fan-count">{num(count)}</span>
      </div>
      <div class="hand-seat">
        {reaction && <ReactionBubble key={reaction.id} reaction={reaction} />}
        <Avatar name={name} seat={seat} robot={robot} clock={clock} />
        <span class={`name-chip p${seat}`}>
          {name}
          {extra}
        </span>
      </div>
    </div>
  );
}

/** My own seat in the bottom bar: avatar with seconds and my reaction bubble. */
export function MySeat({
  name,
  seat,
  clock,
  reaction,
}: {
  name: string;
  seat: Seat;
  clock: TurnClock | null;
  reaction: ShownReaction | null;
}) {
  return (
    <div class="hand-seat mine">
      {reaction && <ReactionBubble key={reaction.id} reaction={reaction} />}
      <Avatar name={name} seat={seat} clock={clock} small showSecs />
    </div>
  );
}

/** The paused and lost-match banners of an online card room. */
export function RoomBanners({
  paused,
  lost,
  host,
  onNewMatch,
  standInFor,
}: {
  paused: boolean;
  lost: boolean;
  host: boolean;
  onNewMatch: () => void;
  /** The guest who left while the computer plays for them. */
  standInFor?: string | null;
}) {
  return (
    <>
      {standInFor && (
        <div class="banner warn" role="status">
          {t.standIn(standInFor, t.handBotName)}
        </div>
      )}
      {paused && <div class="banner warn">{t.paused}</div>}
      {lost && (
        <div class="banner error" role="alert">
          {t.handLost}{' '}
          {host ? (
            <button class="btn small" onClick={onNewMatch}>
              {t.handNewMatch}
            </button>
          ) : (
            t.handWaitNew
          )}
        </div>
      )}
    </>
  );
}
