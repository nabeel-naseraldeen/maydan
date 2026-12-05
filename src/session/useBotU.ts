import { useMemo } from 'preact/hooks';
import { uRounds, type UIntent, type URejectReason, type UView } from '../u';
import { makeUBrain } from './botBrains';
import { U_GAME } from './games';
import { useBotTable } from './useBotTable';
import type { TableGameView } from './useTable';

export { catchDelay, makeUBrain } from './botBrains';

export type UGameView = TableGameView<UView, UIntent, URejectReason>;

/** A U match against the computer, entirely on this device (works offline). */
export function useBotU(
  name: string,
  botName: string,
  rounds = 0,
  random?: () => number,
): UGameView {
  const brain = useMemo(() => makeUBrain(random), []);
  return useBotTable(U_GAME, brain, name, botName, { rounds: uRounds(rounds) });
}
