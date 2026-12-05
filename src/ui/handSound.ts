import type { Seat } from '../game';
import type { HandView } from '../hand';
import type { SoundKind } from './sound';

/** Sounds for what changed between two views of a Hand match, from one player's seat. */
export function handSoundEvents(prev: HandView | null, next: HandView): SoundKind[] {
  const e = next.event;
  if (!prev || !e || prev.event === e || JSON.stringify(prev.event) === JSON.stringify(e)) {
    // same event: only a new turn of ours can still matter
    return [];
  }
  const me: Seat = next.seat;
  const out: SoundKind[] = [];
  switch (e.kind) {
    case 'draw':
    case 'undoTake':
      out.push('cardDraw');
      break;
    case 'turn':
      if (e.melded) out.push('cardMeld');
      if (e.discard !== null) out.push('cardDiscard');
      if (next.phase === 'playing' && next.turn === me) out.push('turn');
      break;
    case 'roundEnd':
      if (e.result.hand) out.push('handWin');
      else out.push(e.result.winner === me ? 'roundWin' : 'roundLose');
      if (next.phase === 'ended') out.push('end');
      break;
    case 'deal':
      out.push('cardShuffle');
      if (next.turn === me) out.push('turn');
      break;
  }
  return out;
}
