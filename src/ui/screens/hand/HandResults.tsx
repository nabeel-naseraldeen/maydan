import type { Seat } from '../../../game';
import { HAND_RULES, type HandView } from '../../../hand';
import { AddFriendButton } from '../InviteFriends';
import { t } from '../../strings';
import { useDigits } from '../../view';
import { Card, Points } from './Card';

/** Round result between rounds; the final standings after the last round. */
export function HandResults({
  view: v,
  onRematch,
  onLeave,
  room = null,
}: {
  view: HandView;
  onRematch: () => void;
  onLeave: () => void;
  /** The online room, to add the other player as a friend. */
  room?: string | null;
}) {
  const { num } = useDigits();
  const r = v.results[v.results.length - 1];
  if (!r) return null;
  const ended = v.phase === 'ended';
  const me = v.seat;
  const winner: Seat | 'draw' =
    v.totals[0] === v.totals[1] ? 'draw' : v.totals[0] < v.totals[1] ? 0 : 1;
  const signed = (n: number) => (
    <bdi dir="ltr">{n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : num(0)}</bdi>
  );
  return (
    <div
      class="overlay hand-results"
      role="dialog"
      aria-label={ended ? t.handMatchOver : t.handRoundOver}
    >
      <div class="hand-results-card">
        <h2>
          {ended ? t.handMatchOver : t.handRoundOver}{' '}
          <small class="muted">{t.handRound(num(v.round), num(HAND_RULES.rounds))}</small>
        </h2>
        {r.hand && <div class="hand-badge">{t.handHandBadge}</div>}
        <p>{r.winner === null ? t.handNoWinner : t.handRoundWinner(v.names[r.winner])}</p>
        <table class="hand-score-table">
          <thead>
            <tr>
              <th />
              <th>{t.handRoundCol}</th>
              <th>{t.handTotal}</th>
            </tr>
          </thead>
          <tbody>
            {([0, 1] as Seat[]).map((s) => (
              <tr key={s} class={`p${s}`}>
                <th>
                  {v.names[s]}
                  {s === me ? ' (أنت)' : ''}
                </th>
                <td class="latin">{signed(r.scores[s])}</td>
                <td class="latin">
                  <b>
                    <Points n={v.totals[s]} />
                  </b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {([0, 1] as Seat[]).some((s) => r.left[s].length > 0) && (
          <div class="hand-left">
            <small class="muted">{t.handLeftCards}</small>
            {([0, 1] as Seat[])
              .filter((s) => r.left[s].length)
              .map((s) => (
                <div key={s} class="hand-left-row" dir="ltr">
                  <span dir="rtl">{v.names[s]}:</span>
                  {r.left[s].map((c) => (
                    <Card key={c} id={c} small />
                  ))}
                </div>
              ))}
          </div>
        )}
        {ended ? (
          <>
            <p class="hand-final">
              {winner === 'draw' ? t.draw : t.handMatchWinner(v.names[winner])}
            </p>
            {v.rematch[me] ? (
              <p class="muted">{t.handWaitingRematch}</p>
            ) : (
              <button class="btn" onClick={onRematch}>
                {t.rematch}
              </button>
            )}
            <button class="btn secondary" onClick={onLeave}>
              {t.home}
            </button>
            <AddFriendButton room={room} />
          </>
        ) : (
          <p class="muted">{t.handNextRound}</p>
        )}
      </div>
    </div>
  );
}
