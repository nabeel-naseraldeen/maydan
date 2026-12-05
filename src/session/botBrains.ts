import { botDraw, botTurn, type HandIntent, type HandState } from '../hand';
import { BOT_CATCH_RATE, botUStep, type UIntent, type UState } from '../u';
import {
  planWordsBot,
  wordsBotNextAt,
  wordsBotStep,
  type WordsBotPlan,
  type WordsIntent,
  type WordsState,
} from '../words';
import { BOT_SEAT, type BotBrain } from './botDriver';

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

export const HAND_BRAIN: BotBrain<HandState, HandIntent> = {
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

/** The computer's own reactions in إنسان حيوان. */
function wordsReaction(prev: WordsState, next: WordsState): string | null {
  const e = next.event;
  if (!e || next.seq === prev.seq) return null;
  if (e.kind === 'roundEnd') {
    const [a, b] = e.result.scores;
    if (b > a) return Math.random() < 0.5 ? '🔥' : '😂';
    return a > b ? (Math.random() < 0.6 ? '😢' : '👏') : null;
  }
  if (e.kind === 'stop' && e.seat !== BOT_SEAT) return '😮';
  return null;
}

/** The computer player for إنسان حيوان: it writes its answers over the first minute. */
export function makeWordsBrain(
  random: () => number = Math.random,
): BotBrain<WordsState, WordsIntent> {
  let plan: WordsBotPlan | null = null;
  const planFor = (s: WordsState) => {
    const key = `${s.round}:${s.letter}`;
    if (!plan || plan.key !== key) plan = planWordsBot(s, random);
    return plan;
  };
  return {
    myMove: (s) =>
      s.phase === 'playing' && wordsBotStep(s, BOT_SEAT, planFor(s), Date.now(), () => 0) !== null,
    step(s, play) {
      const i = wordsBotStep(s, BOT_SEAT, planFor(s), Date.now(), random);
      if (i) play(i);
    },
    react: wordsReaction,
    nextAt: (s) => (s.phase === 'playing' ? wordsBotNextAt(s, planFor(s), Date.now()) : null),
    rematch: { type: 'rematch' },
  };
}
