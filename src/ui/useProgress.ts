import { useEffect, useRef, useState } from 'preact/hooks';
import {
  BADGES,
  checkLive,
  finishMatch,
  loadProgress,
  saveProgress,
  type Badge,
  type Record3,
} from './progress';
import type { GameView } from './view';

export interface ProgressInfo {
  /** Record against the current opponent, once the match has ended. */
  h2h: Record3 | null;
  /** Badges earned during this match. */
  earned: Badge[];
}

const byId = (id: string) => BADGES.find((b) => b.id === id)!;

/**
 * Online matches only: award badges as they are earned and record the result once per match.
 * Returns the info for the result screen and the queue of badges to celebrate.
 */
export function useProgress(view: GameView, code: string) {
  const { state } = view;
  const me = view.mySeats[0];
  const progress = useRef(loadProgress());
  const [info, setInfo] = useState<ProgressInfo>({ h2h: null, earned: [] });
  const [toasts, setToasts] = useState<Badge[]>([]);

  // new match (rematch): start a fresh list
  useEffect(() => setInfo({ h2h: null, earned: [] }), [state.round]);

  const earn = (ids: string[]) => {
    if (!ids.length) return;
    const badges = ids.map(byId);
    setToasts((q) => [...q, ...badges]);
    setInfo((i) => ({ ...i, earned: [...i.earned, ...badges] }));
  };

  useEffect(() => {
    if (state.phase === 'reveal') {
      const r = checkLive(progress.current, state, me);
      if (r.earned.length) {
        progress.current = r.progress;
        saveProgress(r.progress);
        earn(r.earned);
      }
    } else if (state.phase === 'ended') {
      const r = finishMatch(progress.current, state, me, `${code}:${state.round}`);
      if (r.progress !== progress.current) {
        progress.current = r.progress;
        saveProgress(r.progress);
      }
      earn(r.earned);
      const opponent = state.names[me === 0 ? 1 : 0] || '?';
      setInfo((i) => ({ ...i, h2h: progress.current.h2h[opponent] ?? null }));
    }
  }, [state.phase, state.log?.length]);

  const dismiss = () => setToasts((q) => q.slice(1));
  return { info, toast: toasts[0] ?? null, dismiss };
}
