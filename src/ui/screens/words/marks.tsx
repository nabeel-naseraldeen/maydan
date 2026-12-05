import type { Check, Judgement } from '../../../words';
import { t } from '../../strings';

/** A small mark after an answer: known ✓, wrong letter ✗, new word ? (or the other player's decision). */
export function AnswerMark({ check, judged }: { check?: Check; judged?: Judgement }) {
  if (!check || check === 'empty') return null;
  if (check === 'ok')
    return (
      <span class="w-mark ok" aria-label={t.wMarkOk}>
        ✓
      </span>
    );
  if (check === 'letter')
    return (
      <span class="w-mark bad" aria-label={t.wMarkLetter}>
        ✗
      </span>
    );
  if (judged === 'no')
    return (
      <span class="w-mark bad" aria-label={t.wFinal.rejected}>
        ✗
      </span>
    );
  if (judged)
    return (
      <span class="w-mark ok" aria-label={t.wMarkOk}>
        ✓
      </span>
    );
  return (
    <span class="w-mark ask" aria-label={t.wMarkAsk}>
      ?
    </span>
  );
}
