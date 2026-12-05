import { describe, expect, it } from 'vitest';
import {
  addLearnedWords,
  applyWordsIntent,
  dealWordsRound,
  checkAnswer,
  newWordsLobby,
  normalizeWord,
  planWordsBot,
  resolveWord,
  sameWord,
  startWordsMatch,
  startsWithLetter,
  timeoutWords,
  WORDS_LETTERS,
  WORDS_RULES,
  wordsBotStep,
  wordsCats,
  wordsFor,
  wordsRounds,
  wordsViewFor,
  type WordsIntent,
  type WordsState,
} from '../src/words';
import { WORDS_CATEGORIES } from '../src/words/rules';
import { seededRandom } from '../src/content/rng';

const r = seededRandom(3);
const step = (s: WordsState, seat: 0 | 1, i: WordsIntent, now = 0) => {
  const res = applyWordsIntent(s, seat, i, r, now);
  if (!res.ok) throw new Error(res.reason);
  return res.state;
};
/** A match at a fixed letter. */
const at = (letter: string, cats = ['person', 'animal', 'plant', 'thing', 'country']) => ({
  ...startWordsMatch(newWordsLobby(['هدى', 'علي'], 3, cats), r, 0),
  letter,
});

describe('spelling', () => {
  it('treats common spelling variants as the same word', () => {
    expect(normalizeWord('أَحْمَد')).toBe('احمد');
    expect(resolveWord('animal', 'سلحفاه')).not.toBeNull();
    expect(resolveWord('animal', 'السلحفاة')).not.toBeNull();
    expect(resolveWord('country', 'السعوديه')).not.toBeNull();
    expect(resolveWord('plant', 'برتقاله')).not.toBeNull(); // one slip
    expect(resolveWord('animal', 'كمبيوتر')).toBeNull();
  });
  it('checks the letter with or without «ال»', () => {
    expect(startsWithLetter('السعودية', 'س')).toBe(true);
    expect(startsWithLetter('إبراهيم', 'ا')).toBe(true);
    expect(startsWithLetter('آمنة', 'ا')).toBe(true);
    expect(startsWithLetter('باب', 'ت')).toBe(false);
  });
  it('knows the same word written two ways', () => {
    expect(sameWord('animal', 'سلحفاة', 'السلحفاه')).toBe(true);
    expect(sameWord('animal', 'سلحفاة', 'سنجاب')).toBe(false);
  });
  it('has list words for every letter in the main categories', () => {
    for (const l of WORDS_LETTERS)
      for (const c of ['person', 'animal', 'country'] as const)
        expect(wordsFor(c, l).length, `${c} ${l}`).toBeGreaterThan(0);
  });
  it('learned words count like built-in ones', () => {
    expect(resolveWord('food', 'مطازيز')).toBeNull();
    addLearnedWords([
      { cat: 'food', word: 'مطازيز' },
      { cat: 'nope', word: 'x' },
    ]);
    expect(resolveWord('food', 'مطازيز')).not.toBeNull();
  });
});

describe('a round', () => {
  it('deals a fresh letter each round and hides the other answers while writing', () => {
    let s = startWordsMatch(newWordsLobby(['a', 'b'], 7), r, 0);
    const seen = new Set([s.letter]);
    for (let i = 0; i < 6; i++) {
      s = dealWordsRound(timeoutWords(s, r, 0), r, 0);
      seen.add(s.letter);
    }
    expect(seen.size).toBe(7);
    let w = step(at('ب'), 0, { type: 'write', answers: { person: 'باسل' } });
    w = step(w, 1, { type: 'write', answers: { animal: 'بطة' } });
    expect(wordsViewFor(w, 1).answers[0]).toEqual({});
    expect(wordsViewFor(w, 1).filled).toEqual([1, 1]);
  });

  it('scores 10 unique, 5 same, 0 wrong letter, and the «ستوب!» bonus', () => {
    let s = at('ب');
    s = step(s, 1, { type: 'write', answers: { person: 'باسل', animal: 'بطة', plant: 'تفاح' } });
    expect(applyWordsIntent(s, 0, { type: 'stop', answers: { person: 'بدر' } }, r, 0).ok).toBe(
      false,
    );
    const full = { person: 'بدر', animal: 'البطة', plant: 'بصل', thing: 'باب', country: 'البحرين' };
    s = step(s, 0, { type: 'stop', answers: full }, 1000);
    expect(s.stopBy).toBe(0);
    expect(s.deadline).toBe(1000 + WORDS_RULES.stopGraceMs);
    s = timeoutWords(s, r, 7000);
    expect(s.stage).toBe('review');
    s = timeoutWords(s, r, 50_000); // nobody marked anything: the app's check stands
    expect(s.phase).toBe('roundEnd');
    const res = s.results[0];
    expect(res.final[0].animal).toBe('same');
    expect(res.points[0].animal).toBe(5);
    expect(res.points[1].plant).toBe(0); // تفاح is not ب
    expect(res.final[1].thing).toBe('empty');
    expect(res.scores).toEqual([10 + 5 + 10 + 10 + 10 + 5, 10 + 5]);
  });

  it('lets the other player accept or reject an unknown word', () => {
    let s = at('ب');
    s = step(s, 0, { type: 'write', answers: { person: 'بزبوز', animal: 'بطة' } });
    s = step(s, 1, { type: 'write', answers: { animal: 'بلبل' } });
    s = timeoutWords(s, r, 1);
    expect(s.stage).toBe('review');
    expect(s.checks[0].person).toBe('ask');
    // both review: each has something of the other's to look at
    expect(s.done).toEqual([false, false]);
    const finish = (st: WordsState) => step(step(st, 0, { type: 'done' }), 1, { type: 'done' });
    const yes = finish(step(s, 1, { type: 'judge', cat: 'person', ok: true }));
    expect(yes.phase).toBe('roundEnd');
    expect(yes.results[0].points[0].person).toBe(10);
    expect(yes.results[0].learned).toEqual([{ cat: 'person', word: 'بزبوز' }]);
    expect(yes.results[0].overruled[0]).toEqual({});
    const nope = finish(step(s, 1, { type: 'judge', cat: 'person', ok: false }));
    expect(nope.results[0].final[0].person).toBe('rejected');
    expect(nope.results[0].overruled[0].person).toBe(true);
    // time runs out: accepted, but not learned
    const late = timeoutWords(s, r, 99);
    expect(late.results[0].points[0].person).toBe(10);
    expect(late.results[0].learned).toEqual([]);
  });

  it('lets each player mark any of the other answers, overruling the app', () => {
    let s = at('ب');
    s = step(s, 0, { type: 'write', answers: { animal: 'بطة', plant: 'تفاح' } });
    s = step(s, 1, { type: 'write', answers: { animal: 'بلبل' } });
    s = timeoutWords(s, r, 1);
    expect(s.checks[0].animal).toBe('ok');
    expect(s.checks[0].plant).toBe('letter');
    // empty answers and your own answers cannot be marked
    expect(applyWordsIntent(s, 1, { type: 'judge', cat: 'thing', ok: true }, r, 0).ok).toBe(false);
    // a mark can change until «تم»
    s = step(s, 1, { type: 'judge', cat: 'animal', ok: true });
    s = step(s, 1, { type: 'judge', cat: 'animal', ok: false });
    s = step(s, 1, { type: 'judge', cat: 'plant', ok: true });
    s = step(s, 1, { type: 'done' });
    expect(applyWordsIntent(s, 1, { type: 'judge', cat: 'animal', ok: true }, r, 0).ok).toBe(false);
    s = step(s, 0, { type: 'done' });
    const res = s.results[0];
    expect(res.final[0].animal).toBe('rejected');
    expect(res.final[0].plant).toBe('unique');
    expect(res.overruled[0]).toEqual({ animal: true, plant: true });
    expect(res.learned).toEqual([]);
    // unmarked answers follow the app
    expect(res.final[1].animal).toBe('unique');
  });

  it('goes through the whole alphabet before a letter comes again, across matches', () => {
    let s = newWordsLobby(['a', 'b'], 7);
    const seen: string[] = [];
    for (let m = 0; m < 4; m++) {
      s = startWordsMatch({ ...s, phase: 'ended' }, Math.random, 0);
      const inMatch = [s.letter];
      for (let i = 1; i < 7; i++) {
        s = dealWordsRound(s, Math.random, 0);
        inMatch.push(s.letter);
      }
      expect(new Set(inMatch).size).toBe(7); // never twice in one match
      seen.push(...inMatch);
    }
    // the first 28 letters dealt are the whole alphabet
    expect(new Set(seen.slice(0, 28)).size).toBe(WORDS_LETTERS.length);
    // and the next cycle does not open with the letter that closed the last
    expect(seen[28]).not.toBe(seen[27]);
  });

  it('ends after the chosen number of letters, and a rematch starts over', () => {
    let s = startWordsMatch(newWordsLobby(['a', 'b'], 3), r, 0);
    for (let i = 0; i < 3; i++) {
      s = timeoutWords(s, r, 0);
      if (s.phase === 'roundEnd') s = dealWordsRound(s, r, 0);
    }
    expect(s.phase).toBe('ended');
    s = step(step(s, 0, { type: 'rematch' }), 1, { type: 'rematch' });
    expect(s.phase).toBe('playing');
    expect(s.round).toBe(1);
    expect(s.totals).toEqual([0, 0]);
  });

  it('validates settings', () => {
    expect(wordsRounds(4)).toBe(5);
    expect(wordsRounds(7)).toBe(7);
    expect(wordsCats(['animal'])).toHaveLength(5);
    expect(wordsCats([...WORDS_CATEGORIES])).toHaveLength(6);
    expect(checkAnswer('animal', 'ب', '')).toBe('empty');
  });
});

describe('the computer', () => {
  it('writes its answers over time, then calls «ستوب!»', () => {
    const s0 = at('م');
    const plan = { ...planWordsBot(s0, seededRandom(1)) };
    plan.items = plan.items.map((i) => ({ ...i, word: wordsFor(i.cat, 'م')[0] }));
    plan.stopAt = Math.max(...plan.items.map((i) => i.at)) + 1000;
    expect(wordsBotStep(s0, 1, plan, 0, r)).toBeNull();
    let s = s0;
    for (let now = 0; now < WORDS_RULES.writeMs && s.stopBy === null; now += 500) {
      const i = wordsBotStep(s, 1, plan, now, r);
      if (i) s = step(s, 1, i, now);
    }
    expect(s.stopBy).toBe(1);
  });
});
