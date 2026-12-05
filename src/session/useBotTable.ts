import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../game';
import type { ShownReaction } from '../ui/view';
import { TableHostEngine, type CardGame, type CardMatch, type TableSnapshot } from './cardRoom';
import { isReaction, REACTION_GAP_MS, VOICE_GAP_MS } from './reactions';
import { voiceLine } from './voiceLines';
import { parsePackKey } from './voicePack';
import { packClip } from './voicePackStore';
import type { TableGameView } from './useTable';

export const BOT_CODE = 'BOT';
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
}

/** How long the bot "thinks" before each step, so its moves can be followed. */
const thinkMs = () => 900 + Math.random() * 900;

/** A card match against the computer, entirely on this device (works offline). */
export function useBotTable<S extends CardMatch, V extends CardMatch, I, R extends string>(
  game: CardGame<S, V, I, R>,
  brain: BotBrain<S, I>,
  name: string,
  botName: string,
): TableGameView<V, I, R> {
  const engine = useMemo(
    () => new TableHostEngine<S, I, R>(game, game.newLobby([name, botName])),
    [],
  );
  const make = (s: S, version: number, reject: TableSnapshot<V, R>['reject'] = null) => ({
    view: game.viewFor(s, 0),
    version,
    seat: 0 as Seat,
    code: BOT_CODE,
    opponentConnected: true,
    paused: false,
    lost: false,
    reject,
    error: null,
  });
  const [snap, setSnap] = useState<TableSnapshot<V, R>>(() => make(engine.state, 0));
  const [shown, setShown] = useState<[ShownReaction | null, ShownReaction | null]>([null, null]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const rejectId = useRef(0);
  const reactId = useRef(Date.now());
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };

  const lastSent = useRef(0);
  const show = (seat: Seat, emoji: string) => {
    if (!isReaction(emoji)) return;
    const clip = parsePackKey(emoji) ? packClip(emoji) : null;
    if (seat === 0) {
      // same pacing as an online room: voices at least 2.5 s apart
      const gap = clip || voiceLine(emoji) ? VOICE_GAP_MS : REACTION_GAP_MS;
      if (Date.now() - lastSent.current < gap) return;
      lastSent.current = Date.now();
    }
    const id = ++reactId.current;
    setShown((cur) => {
      const next = [...cur] as typeof cur;
      next[seat] = clip ? { emoji, id, icon: clip.emoji, label: clip.label } : { emoji, id };
      return next;
    });
    later(
      () =>
        setShown((cur) => {
          if (cur[seat]?.id !== id) return cur;
          const next = [...cur] as typeof cur;
          next[seat] = null;
          return next;
        }),
      2500,
    );
  };

  useEffect(() => {
    let version = 0;
    let prev = engine.state;
    let stepTimer: ReturnType<typeof setTimeout> | null = null;
    let watchTimer: ReturnType<typeof setTimeout> | null = null;
    const play = (i: I) => engine.intent(BOT_SEAT, i);
    const off = engine.subscribe((s) => {
      setSnap(make(s, ++version));
      const r = brain.react(prev, s);
      if (r) later(() => show(BOT_SEAT, r), 700);
      const dealt = (s as { event?: { kind?: string } | null }).event?.kind === 'deal';
      prev = s;
      if (s.phase === 'ended') {
        const rematch = (s as unknown as { rematch?: [boolean, boolean] }).rematch;
        if (rematch?.[0] && !rematch[BOT_SEAT]) later(() => play(brain.rematch), 600);
      }
      // one pending step at a time: every new state re-plans the computer's next move
      if (stepTimer) clearTimeout(stepTimer);
      stepTimer = null;
      if (s.phase === 'playing' && brain.myMove(s)) {
        stepTimer = later(
          () => {
            stepTimer = null;
            if (engine.state.phase === 'playing' && brain.myMove(engine.state))
              brain.step(engine.state, play, () => engine.state);
          },
          thinkMs() + (dealt ? 1200 : 0),
        );
      }
      if (watchTimer) clearTimeout(watchTimer);
      watchTimer = null;
      const w = brain.watch?.(s);
      if (w) watchTimer = later(() => play(w.intent), w.delay);
    });
    engine.start([name, botName]);
    return () => {
      off();
      engine.dispose();
      timers.current.forEach(clearTimeout);
    };
  }, [engine]);

  return {
    view: snap.view,
    snap,
    send: (intent) => {
      const reason = engine.intent(0, intent);
      if (reason) setSnap((s) => ({ ...s, reject: { reason, id: ++rejectId.current } }));
    },
    newMatch: () => engine.restart(),
    hostNow: Date.now,
    reactions: { send: (key) => show(0, key), shown },
  };
}
