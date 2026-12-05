import type { UView } from '../u';
import type { SoundKind } from './sound';

/** Sounds for what changed between two views of a U match, from one player's seat. */
export function uSoundEvents(prev: UView | null, next: UView): SoundKind[] {
  const e = next.event;
  const me = next.seat;
  const myTurnNow = next.phase === 'playing' && next.turn === me && !next.needColour;
  if (!prev) {
    if (e?.kind !== 'deal' || next.phase !== 'playing') return [];
    return myTurnNow ? ['cardShuffle', 'cardDeal', 'turn'] : ['cardShuffle', 'cardDeal'];
  }
  if (!e || next.seq === prev.seq) return [];
  const out: SoundKind[] = [];
  const turnGained = myTurnNow && (prev.turn !== me || prev.needColour);
  switch (e.kind) {
    case 'deal':
      out.push('cardShuffle', 'cardDeal');
      break;
    case 'play':
      out.push('cardDiscard');
      if (e.hit && e.seat !== me) out.push('uHit');
      else if (e.hit) out.push('cardDraw');
      break;
    case 'draw':
      out.push('cardDraw');
      break;
    case 'colour':
      out.push('cardPlace');
      break;
    case 'call':
      out.push('uCall');
      break;
    case 'catch':
      out.push(e.target === me ? 'uHit' : 'cardDraw');
      break;
    case 'roundEnd':
      out.push(e.result.winner === me ? 'roundWin' : 'roundLose');
      if (next.phase === 'ended') out.push('end');
      break;
  }
  if (turnGained && e.kind !== 'roundEnd') out.push('turn');
  return out;
}
