import type { Seat } from '../../../game';
import { showLetter, wordsMatchWinner, type WordsView } from '../../../words';
import { AddFriendButton } from '../InviteFriends';
import { t } from '../../strings';
import { useDigits } from '../../view';
import { Points } from '../table/Points';

/** The letter's result: every answer with its points; the final standings after the last letter. */
export function WordsResults({
  view: v,
  onRematch,
  onLeave,
  room = null,
}: {
  view: WordsView;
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
  const champion = wordsMatchWinner(v);
  const seats: Seat[] = [me, me === 0 ? 1 : 0];
  return (
    <div
      class="overlay hand-results w-results"
      role="dialog"
      aria-label={ended ? t.handMatchOver : t.handRoundOver}
    >
      <div class="hand-results-card">
        <h2>
          {ended ? t.handMatchOver : t.handRoundOver}{' '}
          <small class="muted">({t.wLetterRound(num(v.round), num(v.rounds))})</small>
        </h2>
        <div class="w-result-letter" aria-label={t.wLetterIs}>
          {showLetter(r.letter)}
        </div>
        <table class="hand-score-table w-result-table">
          <thead>
            <tr>
              <th />
              {seats.map((s) => (
                <th key={s} class={`p${s}`}>
                  {s === me ? t.wYou : v.names[s]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {v.cats.map((c) => (
              <tr key={c}>
                <th>
                  <span aria-hidden="true">{t.wCatIcons[c]}</span> {t.wCats[c]}
                </th>
                {seats.map((s) => {
                  const f = r.final[s][c];
                  return (
                    <td key={s} class={`w-res ${f}`}>
                      <span class="w-res-word">{r.answers[s][c] || t.wEmpty}</span>{' '}
                      <small>{f && f !== 'empty' ? t.wFinal[f] : ''}</small>
                      {r.overruled?.[s]?.[c] && (
                        <span class="w-human" title={t.wOverruled} aria-label={t.wOverruled}>
                          👤
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr class="w-res-total">
              <th>{t.handRoundCol}</th>
              {seats.map((s) => (
                <td key={s} class="latin">
                  <b>{t.wRoundScore(num(r.scores[s]))}</b>
                </td>
              ))}
            </tr>
            <tr>
              <th>{t.handTotal}</th>
              {seats.map((s) => (
                <td key={s} class="latin">
                  <b>
                    <Points n={v.totals[s]} />
                  </b>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        {r.stopBy !== null && r.bonus[r.stopBy] > 0 && (
          <p class="w-bonus">⚡ {r.stopBy === me ? t.wBonusMine : t.wBonus(v.names[r.stopBy])}</p>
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
          <p class="muted">{t.wNextLetter}</p>
        )}
      </div>
    </div>
  );
}
