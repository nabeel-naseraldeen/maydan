import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../game';
import { botDraw, botTurn, newLobby, viewFor, type HandIntent, type HandState } from '../hand';
import type { ShownReaction } from '../ui/view';
import { HandHostEngine } from './handHost';
import { isReaction, REACTION_GAP_MS, VOICE_GAP_MS } from './reactions';
import { voiceLine } from './voiceLines';
import { parsePackKey } from './voicePack';
import { packClip } from './voicePackStore';
import type { HandSnapshot } from './handOnline';
import type { HandGameView } from './useHand';

export const BOT_CODE = 'BOT';
const BOT: Seat = 1;

/** How long the bot "thinks" before each step, so its moves can be followed. */
const thinkMs = () => 900 + Math.random() * 900;

/** The bot's own reactions: a few emojis at the moments that call for them. */
function botReaction(prev: HandState, next: HandState): string | null {
  const e = next.event;
  if (!e || e === prev.event) return null;
  if (e.kind === 'roundEnd') {
    if (e.result.winner === BOT) return e.result.hand ? '🔥' : '😂';
    return Math.random() < 0.6 ? '😢' : '👏';
  }
  if (e.kind === 'turn' && e.seat !== BOT && e.melded && Math.random() < 0.35) return '😮';
  return null;
}

/** A Saudi Hand match against the computer, entirely on this device (works offline). */
export function useBotHand(name: string, botName: string): HandGameView {
  const engine = useMemo(() => new HandHostEngine(newLobby([name, botName])), []);
  const make = (s: HandState, version: number, reject: HandSnapshot['reject'] = null) => ({
    view: viewFor(s, 0),
    version,
    seat: 0 as Seat,
    code: BOT_CODE,
    opponentConnected: true,
    paused: false,
    lost: false,
    reject,
    error: null,
  });
  const [snap, setSnap] = useState<HandSnapshot>(() => make(engine.state, 0));
  const [shown, setShown] = useState<[ShownReaction | null, ShownReaction | null]>([null, null]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const rejectId = useRef(0);
  const reactId = useRef(Date.now());
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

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
    let acting = false;
    const botStep = () => {
      const s = engine.state;
      if (s.phase !== 'playing' || s.turn !== BOT) return void (acting = false);
      const play = (i: HandIntent) => engine.intent(BOT, i);
      if (!s.drawn) {
        if (play(botDraw(s, BOT))) play({ type: 'draw', from: 'stock' });
        return later(botStep, thinkMs());
      }
      const turn = botTurn(s, BOT);
      if (play(turn) === null) return void (acting = false);
      // the plan was refused: fall back to a plain discard so the match never stalls
      if (s.taken !== null) play({ type: 'undoTake' });
      const t = engine.state;
      const hand = t.hands[BOT];
      const discard = [...hand].sort((a, b) => b - a).find((c) => c < 104) ?? hand[0];
      play({ type: 'endTurn', melds: [], layoffs: [], swaps: [], discard });
      acting = false;
    };
    const off = engine.subscribe((s) => {
      setSnap(make(s, ++version));
      const r = botReaction(prev, s);
      if (r) later(() => show(BOT, r), 700);
      prev = s;
      if (s.phase === 'ended' && s.rematch[0] && !s.rematch[BOT]) {
        later(() => engine.intent(BOT, { type: 'rematch' }), 600);
      }
      if (s.phase === 'playing' && s.turn === BOT && !acting) {
        acting = true;
        later(botStep, thinkMs() + (s.event?.kind === 'deal' ? 1200 : 0));
      }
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
