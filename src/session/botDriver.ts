import type { Seat } from '../game';
import type { CardMatch, TableHostEngine } from './cardRoom';

export const BOT_SEAT: Seat = 1;

/** How the computer plays one card game. */
export interface BotBrain<S, I> {
  /** Is it the computer's move now? */
  myMove(s: S): boolean;
  /** Make the computer's next step; `play` applies one of its intents and returns a refusal reason, `now` reads the latest state. */
  step(s: S, play: (i: I) => string | null, now: () => S): void;
  /** An emoji for what just happened, or null. */
  react(prev: S, next: S): string | null;
  /** Something to do outside its own turn (catching a forgotten call), with a delay. */
  watch?(s: S): { intent: I; delay: number } | null;
  /** The rematch intent. */
  rematch: I;
  /** When the computer next wants to act although nothing changed (a timed answer), or null. */
  nextAt?(s: S): number | null;
}

/** How long the bot "thinks" before each step, so its moves can be followed. */
const thinkMs = () => 900 + Math.random() * 900;

/**
 * Runs the computer in seat 1 of a local match: it thinks before each step,
 * reacts, watches for chances outside its turn, and agrees to a rematch.
 * Returns a function that stops it.
 */
export function driveBot<S extends CardMatch, I, R extends string>(
  engine: TableHostEngine<S, I, R>,
  brain: BotBrain<S, I>,
  on: {
    onState?: (s: S) => void;
    onReact?: (emoji: string) => void;
    /** Agree to a rematch (a local match); a stand-in for an absent player does not. */
    rematch?: boolean;
  },
): () => void {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const cancel = (id: ReturnType<typeof setTimeout> | null) => {
    if (id === null) return;
    clearTimeout(id);
    timers.delete(id);
  };
  let prev = engine.state;
  let stepTimer: ReturnType<typeof setTimeout> | null = null;
  let watchTimer: ReturnType<typeof setTimeout> | null = null;
  let wakeTimer: ReturnType<typeof setTimeout> | null = null;
  const play = (i: I) => engine.intent(BOT_SEAT, i);
  /** Plan the computer's next move for state `s`. */
  const plan = (s: S, dealt: boolean) => {
    // one pending step at a time: a new state re-plans the computer's next move,
    // but a step already waiting stays (the other player's moves must not hold it back)
    const mine = s.phase === 'playing' && brain.myMove(s);
    if (!mine) {
      cancel(stepTimer);
      stepTimer = null;
    }
    if (mine && !stepTimer) {
      stepTimer = later(
        () => {
          stepTimer = null;
          if (engine.state.phase === 'playing' && brain.myMove(engine.state))
            brain.step(engine.state, play, () => engine.state);
        },
        thinkMs() + (dealt ? 1200 : 0),
      );
    }
    cancel(watchTimer);
    watchTimer = null;
    const w = brain.watch?.(s);
    if (w) watchTimer = later(() => play(w.intent), w.delay);
    cancel(wakeTimer);
    wakeTimer = null;
    const at = brain.nextAt?.(s);
    if (at != null && !stepTimer)
      wakeTimer = later(() => plan(engine.state, false), Math.max(0, at - Date.now()));
  };
  const off = engine.subscribe((s) => {
    on.onState?.(s);
    const r = brain.react(prev, s);
    if (r) later(() => on.onReact?.(r), 700);
    const dealt = (s as { event?: { kind?: string } | null }).event?.kind === 'deal';
    prev = s;
    if (s.phase === 'ended' && on.rematch !== false) {
      const rematch = (s as unknown as { rematch?: [boolean, boolean] }).rematch;
      if (rematch?.[0] && !rematch[BOT_SEAT]) later(() => play(brain.rematch), 600);
    }
    plan(s, dealt);
  });
  // taking over in the middle of a match: act on the state as it is now
  plan(engine.state, false);
  return () => {
    off();
    timers.forEach(clearTimeout);
    timers.clear();
  };
}
