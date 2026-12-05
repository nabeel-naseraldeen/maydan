import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TableHostEngine } from '../src/session/cardRoom';
import { driveBot } from '../src/session/botDriver';
import { makeWordsBrain } from '../src/session/botBrains';
import { WORDS_GAME } from '../src/session/games';
import { newWordsLobby, WORDS_RULES, type WordsIntent, type WordsState } from '../src/words';
import { seededRandom } from '../src/content/rng';

describe('the computer in a live match', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps writing while the other player types, and judges unknown words', async () => {
    const engine = new TableHostEngine<WordsState, WordsIntent, string>(
      WORDS_GAME,
      newWordsLobby(['هدى', 'أبو ميدان'], 3),
      { random: seededRandom(2) },
    );
    const stop = driveBot(engine, makeWordsBrain(seededRandom(4)), { rematch: false });
    engine.start(['هدى', 'أبو ميدان']);
    const letter = engine.state.letter;
    // the player keeps typing (a new state every 700 ms) and writes an unknown word
    for (let t = 0; t < 95_000; t += 700) {
      if (engine.state.stage === 'write' && engine.state.phase === 'playing')
        engine.intent(0, {
          type: 'write',
          answers: { person: letter + 'زبوزي' + (t % 2 ? '' : 'ا') },
        });
      await vi.advanceTimersByTimeAsync(700);
    }
    const s = engine.state;
    expect(s.results.length + (s.stage === 'review' ? 1 : 0)).toBeGreaterThan(0);
    const filled = Object.keys(s.results[0]?.answers[1] ?? s.answers[1]).length;
    expect(filled).toBeGreaterThan(1);
    // by now the unknown word has been judged by the computer (never learned)
    await vi.advanceTimersByTimeAsync(WORDS_RULES.reviewMs);
    expect(engine.state.results[0].learned).toEqual([]);
    stop();
    engine.dispose();
  });
});
