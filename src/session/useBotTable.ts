import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../game';
import type { ShownReaction } from '../ui/view';
import { TableHostEngine, type CardGame, type CardMatch, type TableSnapshot } from './cardRoom';
import { BOT_SEAT, driveBot, type BotBrain } from './botDriver';
import { isReaction, REACTION_GAP_MS, VOICE_GAP_MS } from './reactions';
import { voiceLine } from './voiceLines';
import { parsePackKey } from './voicePack';
import { packClip } from './voicePackStore';
import type { TableGameView } from './useTable';

export const BOT_CODE = 'BOT';
export { BOT_SEAT, driveBot, type BotBrain } from './botDriver';

/** A card match against the computer, entirely on this device (works offline). */
export function useBotTable<S extends CardMatch, V extends CardMatch, I, R extends string>(
  game: CardGame<S, V, I, R>,
  brain: BotBrain<S, I>,
  name: string,
  botName: string,
  /** Match settings for the lobby (U's number of rounds). */
  settings: Partial<S> = {},
): TableGameView<V, I, R> {
  const engine = useMemo(
    () => new TableHostEngine<S, I, R>(game, { ...game.newLobby([name, botName]), ...settings }),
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
    const stop = driveBot(engine, brain, {
      onState: (s) => setSnap(make(s, ++version)),
      onReact: (emoji) => show(BOT_SEAT, emoji),
    });
    engine.start([name, botName]);
    return () => {
      stop();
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
