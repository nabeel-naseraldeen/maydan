import type { Seat } from '../../../game';
import { U_RULES, uPoints, type UView } from '../../../u';
import { AddFriendButton } from '../InviteFriends';
import { t } from '../../strings';
import { useDigits } from '../../view';
import { Points } from '../table/Points';
import { UCard } from './UCard';

/** The round result between rounds; the final standings once someone reaches 500. */
export function UResults({
  view: v,
  onRematch,
  onLeave,
  room = null,
}: {
  view: UView;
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
  const loser: Seat = r.winner === 0 ? 1 : 0;
  const champion: Seat | 'draw' =
    v.totals[0] === v.totals[1] ? 'draw' : v.totals[0] > v.totals[1] ? 0 : 1;
  return (
    <div
      class="overlay hand-results"
      role="dialog"
      aria-label={ended ? t.handMatchOver : t.handRoundOver}
    >
      <div class="hand-results-card">
        <h2>
          {ended ? t.handMatchOver : t.handRoundOver}{' '}
          <small class="muted">
            ({v.rounds ? t.handRound(num(v.round), num(v.rounds)) : num(v.round)})
          </small>
        </h2>
        <p>{t.handRoundWinner(v.names[r.winner])}</p>
        <p class="u-points">{t.uRoundPoints(num(r.points))}</p>
        <table class="hand-score-table">
          <thead>
            <tr>
              <th />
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
                <td class="latin">
                  <b>
                    <Points n={v.totals[s]} />
                  </b>
                  {!v.rounds && (
                    <small class="muted">
                      {' '}
                      / <bdi dir="ltr">{num(U_RULES.target)}</bdi>
                    </small>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {r.left[loser].length > 0 && (
          <div class="hand-left">
            <small class="muted">
              {t.uLeftCards} ({v.names[loser]})
            </small>
            <div class="hand-left-row u-left" dir="ltr">
              {r.left[loser].map((c) => (
                <span key={c} class="u-left-card">
                  <UCard id={c} small />
                  <small class="latin">{num(uPoints(c))}</small>
                </span>
              ))}
            </div>
          </div>
        )}
        {ended ? (
          <>
            <p class="hand-final">
              {champion === 'draw' ? t.draw : t.handMatchWinner(v.names[champion])}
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
