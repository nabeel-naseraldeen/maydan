import { botDraw, botTurn, type HandIntent, type HandState } from '../hand';
import { HAND_GAME } from './games';
import type { HandGameView } from './useHand';
import { BOT_SEAT, useBotTable, type BotBrain } from './useBotTable';

export { BOT_CODE } from './useBotTable';

/** The bot's own reactions: a few emojis at the moments that call for them. */
function handReaction(prev: HandState, next: HandState): string | null {
  const e = next.event;
  if (!e || e === prev.event) return null;
  if (e.kind === 'roundEnd') {
    if (e.result.winner === BOT_SEAT) return e.result.hand ? '🔥' : '😂';
    return Math.random() < 0.6 ? '😢' : '👏';
  }
  if (e.kind === 'turn' && e.seat !== BOT_SEAT && e.melded && Math.random() < 0.35) return '😮';
  return null;
}

const HAND_BRAIN: BotBrain<HandState, HandIntent> = {
  myMove: (s) => s.turn === BOT_SEAT,
  step(s, play, now) {
    if (!s.drawn) {
      if (play(botDraw(s, BOT_SEAT))) play({ type: 'draw', from: 'stock' });
      return;
    }
    if (play(botTurn(s, BOT_SEAT)) === null) return;
    // the plan was refused: fall back to a plain discard so the match never stalls
    if (s.taken !== null) play({ type: 'undoTake' });
    const hand = now().hands[BOT_SEAT];
    const discard = [...hand].sort((a, b) => b - a).find((c) => c < 104) ?? hand[0];
    play({ type: 'endTurn', melds: [], layoffs: [], swaps: [], discard });
  },
  react: handReaction,
  rematch: { type: 'rematch' },
};

/** A Saudi Hand match against the computer, entirely on this device (works offline). */
export const useBotHand = (name: string, botName: string): HandGameView =>
  useBotTable(HAND_GAME, HAND_BRAIN, name, botName);
