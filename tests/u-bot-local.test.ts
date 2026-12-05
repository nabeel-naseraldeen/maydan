import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TableHostEngine } from '../src/session/cardRoom';
import { U_GAME } from '../src/session/games';
import { driveBot } from '../src/session/useBotTable';
import { makeUBrain } from '../src/session/useBotU';
import {
  botUStep,
  newULobby,
  startUMatch,
  type UIntent,
  type URejectReason,
  type UState,
} from '../src/u';
import { seededRandom } from '../src/content/rng';

/** The player (seat 0) holds two cards and can play one of them on the top card. */
function twoCardsLeft(): UState {
  const s = startUMatch(newULobby(['نبيل', 'أبو ميدان']), seededRandom(4), Date.now());
  const mine = [10, 28]; // a 5 of the first colour, a 2 of the second
  const rest = [...s.stock, ...s.hands[0]].filter((c) => !mine.includes(c) && c !== 9);
  return {
    ...s,
    turn: 0,
    discard: [9], // a 5 of the first colour
    colour: 0,
    needColour: false,
    hasDrawn: false,
    drawn: null,
    hands: [mine, s.hands[1].filter((c) => c !== 9)],
    stock: rest.filter((c) => !s.hands[1].includes(c)),
    called: [false, false],
    catchable: null,
  };
}

function setup(random: () => number) {
  const engine = new TableHostEngine<UState, UIntent, URejectReason>(U_GAME, twoCardsLeft(), {
    random: seededRandom(1),
  });
  const reactions: string[] = [];
  const stop = driveBot(engine, makeUBrain(random), { onReact: (e) => reactions.push(e) });
  return { engine, stop, reactions };
}

describe('U against the computer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('catches a player who forgot to call «واحدة!» after a short pause', async () => {
    const { engine, stop, reactions } = setup(() => 0); // always notices, shortest pause
    expect(engine.intent(0, { type: 'play', card: 10 })).toBeNull();
    expect(engine.state.catchable).toBe(0);
    await vi.advanceTimersByTimeAsync(700);
    expect(engine.state.hands[0]).toHaveLength(1); // not yet: it takes 0.8 s at least
    await vi.advanceTimersByTimeAsync(200);
    expect(engine.state.hands[0]).toHaveLength(3);
    expect(engine.state.event).toMatchObject({ kind: 'catch', seat: 1, target: 0 });
    await vi.advanceTimersByTimeAsync(800);
    expect(reactions).toContain('😂');
    stop();
    engine.dispose();
  });

  it('sometimes does not notice', async () => {
    const { engine, stop } = setup(() => 0.95);
    engine.intent(0, { type: 'play', card: 10 });
    await vi.advanceTimersByTimeAsync(2500);
    expect(engine.state.event?.kind).not.toBe('catch');
    expect(engine.state.hands[0]).toHaveLength(1);
    stop();
    engine.dispose();
  });

  it('cannot catch a player who called in time', async () => {
    const { engine, stop } = setup(() => 0);
    expect(engine.intent(0, { type: 'call' })).toBeNull();
    engine.intent(0, { type: 'play', card: 10 });
    expect(engine.state.catchable).toBeNull();
    await vi.advanceTimersByTimeAsync(2500);
    expect(engine.state.hands[0]).toHaveLength(1);
    stop();
    engine.dispose();
  });

  it('plays a whole match against itself through the driver without stalling', async () => {
    const engine = new TableHostEngine<UState, UIntent, URejectReason>(
      U_GAME,
      newULobby(['a', 'b']),
      { random: seededRandom(8) },
    );
    // seat 0 plays by the same rules and answers instantly
    const me = seededRandom(3);
    const stop = driveBot(engine, makeUBrain(seededRandom(5)), {});
    engine.start(['a', 'b']);
    for (let i = 0; i < 4000 && engine.state.phase !== 'ended'; i++) {
      const s = engine.state;
      if (s.phase === 'playing' && s.turn === 0) engine.intent(0, botUStep(s, 0, me));
      else await vi.advanceTimersByTimeAsync(500);
    }
    expect(engine.state.phase).toBe('ended');
    stop();
    engine.dispose();
  });
});
