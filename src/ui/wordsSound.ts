import type { WordsView } from '../words';
import type { SoundKind } from './sound';

/** Sounds for what changed between two views of a إنسان حيوان match, from one player's seat. */
export function wordsSoundEvents(prev: WordsView | null, next: WordsView): SoundKind[] {
  const e = next.event;
  if (!prev) return e?.kind === 'letter' && next.phase === 'playing' ? ['wLetter'] : [];
  if (!e || next.seq === prev.seq) return [];
  switch (e.kind) {
    case 'letter':
      return ['wLetter'];
    case 'stop':
      return ['wStop'];
    case 'review':
      return ['open'];
    case 'judge':
      return e.seat === next.seat ? [] : [e.ok ? 'correct' : 'wrong'];
    case 'roundEnd': {
      const me = next.seat;
      const [mine, theirs] = me === 0 ? e.result.scores : [e.result.scores[1], e.result.scores[0]];
      const out: SoundKind[] = [mine >= theirs ? 'roundWin' : 'roundLose'];
      if (next.phase === 'ended') out.push('end');
      return out;
    }
  }
}
