import { HAND_GAME } from './games';
import type { HandGameView } from './useHand';
import { useBotTable } from './useBotTable';
import { HAND_BRAIN } from './botBrains';

export { BOT_CODE } from './useBotTable';

/** A Saudi Hand match against the computer, entirely on this device (works offline). */
export const useBotHand = (name: string, botName: string): HandGameView =>
  useBotTable(HAND_GAME, HAND_BRAIN, name, botName);
