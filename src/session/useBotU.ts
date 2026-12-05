import { useMemo } from 'preact/hooks';
import {
  BOT_CATCH_RATE,
  botUStep,
  type UIntent,
  type URejectReason,
  type UState,
  type UView,
} from '../u';
import { U_GAME } from './games';
import { BOT_SEAT, useBotTable, type BotBrain } from './useBotTable';
import type { TableGameView } from './useTable';

export type UGameView = TableGameView<UView, UIntent, URejectReason>;

/** How long the computer takes to notice a forgotten «واحدة!». */
export const catchDelay = (random: () => number) => 800 + random() * 1200;

/** The computer's own reactions in U. */
function uReaction(prev: UState, next: UState): string | null {
  const e = next.event;
  if (!e || next.seq === prev.seq) return null;
  if (e.kind === 'roundEnd') {
    if (e.result.winner === BOT_SEAT) return Math.random() < 0.5 ? '🔥' : '😂';
    return Math.random() < 0.6 ? '😢' : '👏';
  }
  if (e.kind === 'catch' && e.seat === BOT_SEAT) return '😂';
  if (e.kind === 'play' && e.seat !== BOT_SEAT && e.hit === 4 && Math.random() < 0.6) return '😮';
  return null;
}

/**
 * The computer player for U. It decides once per forgotten call whether it
 * notices (70%), then catches the player after a short pause.
 */
export function makeUBrain(random: () => number = Math.random): BotBrain<UState, UIntent> {
  // the pause before catching, -1 when it did not notice, null when there is nothing to catch
  let noticed: number | null = null;
  const canCatch = (s: UState) => s.phase === 'playing' && s.catchable === 0;
  return {
    myMove: (s) => s.turn === BOT_SEAT,
    step(s, play) {
      // on its own turn it catches before playing, or the chance would be gone
      if (canCatch(s) && noticed !== null && noticed >= 0) return void play({ type: 'catch' });
      play(botUStep(s, BOT_SEAT, random));
    },
    react: uReaction,
    watch(s) {
      if (!canCatch(s)) {
        noticed = null;
        return null;
      }
      if (noticed === null) noticed = random() < BOT_CATCH_RATE ? catchDelay(random) : -1;
      return noticed < 0 ? null : { intent: { type: 'catch' }, delay: noticed };
    },
    rematch: { type: 'rematch' },
  };
}

/** A U match against the computer, entirely on this device (works offline). */
export function useBotU(name: string, botName: string, random?: () => number): UGameView {
  const brain = useMemo(() => makeUBrain(random), []);
  return useBotTable(U_GAME, brain, name, botName);
}
