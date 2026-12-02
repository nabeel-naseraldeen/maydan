import { describe, expect, it } from 'vitest';
import {
  buildBoard,
  canUseLifeline,
  createGame,
  loadoutOf,
  reduce,
  type GameConfig,
  type GameState,
  type LifelineKind,
  type Question,
} from '../src/game';
import { CATS, T0, boardGame, q } from './helpers';

const choose: GameConfig = { perPlayer: 3, tiers: 3, mode: 'classic', chooseLifelines: true };

/** Board-ready game where seat 0 and seat 1 chose the given sets. */
function withLoadout(
  a: LifelineKind[],
  b: LifelineKind[] = ['removeTwo', 'double', 'timeCut'],
): GameState {
  let s = createGame(CATS, ['A', 'B'], choose);
  s = reduce(s, { type: 'chooseLifelines', seat: 0, kinds: a });
  s = reduce(s, { type: 'chooseLifelines', seat: 1, kinds: b });
  CATS.forEach((c, i) => {
    s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
  });
  return reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 3) });
}
const open = (s: GameState, seat: 0 | 1 = 0, col = 0, row = 0) =>
  reduce(s, { type: 'openTile', seat, col, row, now: T0 });

describe('choosing help options', () => {
  it('starts with a loadout step and moves to categories once both have chosen', () => {
    let s = createGame(CATS, ['A', 'B'], choose);
    expect(s.phase).toBe('loadout');
    expect(reduce(s, { type: 'pickCategory', seat: 0, categoryId: 'history' })).toBe(s);
    s = reduce(s, { type: 'chooseLifelines', seat: 0, kinds: ['swap', 'extraTime', 'twoAnswers'] });
    expect(s.phase).toBe('loadout'); // waiting for the opponent
    s = reduce(s, { type: 'chooseLifelines', seat: 1, kinds: ['freeze', 'stealTurn', 'double'] });
    expect(s.phase).toBe('categories');
    expect(loadoutOf(s, 0)).toEqual(['swap', 'extraTime', 'twoAnswers']);
  });

  it('requires exactly three different options, chosen once', () => {
    const s = createGame(CATS, ['A', 'B'], choose);
    expect(reduce(s, { type: 'chooseLifelines', seat: 0, kinds: ['swap', 'swap', 'double'] })).toBe(
      s,
    );
    expect(reduce(s, { type: 'chooseLifelines', seat: 0, kinds: ['swap', 'double'] })).toBe(s);
    const once = reduce(s, {
      type: 'chooseLifelines',
      seat: 0,
      kinds: ['swap', 'double', 'freeze'],
    });
    expect(
      reduce(once, { type: 'chooseLifelines', seat: 0, kinds: ['timeCut', 'double', 'freeze'] }),
    ).toBe(once);
  });

  it('only the chosen options are usable', () => {
    let s = withLoadout(['swap', 'extraTime', 'twoAnswers']);
    s = open(s);
    const avail = canUseLifeline(s, 0);
    expect(avail.extraTime && avail.twoAnswers && avail.swap).toBe(true);
    expect(avail.removeTwo || avail.timeCut).toBe(false);
  });

  it('older matches and matches without choosing keep the classic three', () => {
    const s = boardGame();
    expect(s.phase).toBe('board');
    expect(loadoutOf(s, 0)).toEqual(['removeTwo', 'double', 'timeCut']);
    const { loadout: _l, ...old } = withLoadout(['swap', 'extraTime', 'freeze']);
    expect(loadoutOf(old as GameState, 0)).toEqual(['removeTwo', 'double', 'timeCut']);
  });

  it('buzzer mode allows only double points', () => {
    let s = createGame(CATS, ['A', 'B'], { ...choose, mode: 'buzzer' });
    s = reduce(s, { type: 'chooseLifelines', seat: 0, kinds: ['double', 'freeze', 'stealTurn'] });
    s = reduce(s, { type: 'chooseLifelines', seat: 1, kinds: ['double', 'freeze', 'stealTurn'] });
    CATS.forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    s = reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 3) });
    expect(canUseLifeline(s, 0)).toMatchObject({ double: true, freeze: false });
    expect(canUseLifeline(s, 1).stealTurn).toBe(false);
  });
});

describe('new help options', () => {
  it('extra time adds 15 seconds', () => {
    let s = open(withLoadout(['extraTime', 'double', 'timeCut']));
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'extraTime', now: T0 + 26_000 });
    expect(s.active).toMatchObject({ deadline: T0 + 45_000, limit: 45_000 });
    expect(canUseLifeline(s, 0).extraTime).toBe(false);
  });

  it('block the steal: a wrong answer closes the tile with no steal', () => {
    let s = open(withLoadout(['blockSteal', 'double', 'timeCut']));
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'blockSteal', now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 + 1000 });
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual([0, 0]);
    expect(s.reveal!.scoredBy).toBeNull();
  });

  it('block the steal also covers running out of time', () => {
    let s = open(withLoadout(['blockSteal', 'double', 'timeCut']));
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'blockSteal', now: T0 });
    s = reduce(s, { type: 'timeout', now: T0 + 30_000 });
    expect(s.phase).toBe('reveal');
  });

  it('two answers: scores if either option is right', () => {
    let s = open(withLoadout(['twoAnswers', 'double', 'timeCut']));
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'twoAnswers', now: T0 });
    // a single option is not accepted while two answers is active
    expect(reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 })).toBe(s);
    expect(reduce(s, { type: 'answer', seat: 0, option: 1, option2: 1, now: T0 })).toBe(s);
    const won = reduce(s, { type: 'answer', seat: 0, option: 3, option2: 1, now: T0 + 2000 });
    expect(won.scores).toEqual([200, 0]);
    expect(won.log![0].attempts).toEqual([{ seat: 0, option: 1, correct: true, ms: 2000 }]);
  });

  it('two answers: both wrong gives a steal with both removed', () => {
    let s = open(withLoadout(['twoAnswers', 'double', 'timeCut']));
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'twoAnswers', now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, option2: 2, now: T0 + 1000 });
    expect(s.active).toMatchObject({ stage: 'steal', answerer: 1 });
    expect([...s.active!.hidden].sort()).toEqual([0, 2]);
  });

  it('freeze: the opponent cannot use help options on their next question only', () => {
    let s = withLoadout(['freeze', 'double', 'timeCut'], ['removeTwo', 'double', 'timeCut']);
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'freeze', now: T0 });
    s = open(s);
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    // B's turn: frozen
    expect(canUseLifeline(s, 1).double).toBe(false);
    s = open(s, 1, 1, 0);
    expect(canUseLifeline(s, 1).removeTwo).toBe(false);
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = open(s, 0, 0, 1);
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    // B's following turn: free again
    expect(canUseLifeline(s, 1).double).toBe(true);
  });

  it('steal the turn: play the opponent’s turn, then the turn returns to them', () => {
    let s = withLoadout(['double', 'timeCut', 'removeTwo'], ['stealTurn', 'double', 'timeCut']);
    // A's turn; B steals it
    expect(canUseLifeline(s, 1).stealTurn).toBe(true);
    s = reduce(s, { type: 'useLifeline', seat: 1, kind: 'stealTurn', now: T0 });
    expect(s.turn).toBe(1);
    expect(reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 })).toBe(s);
    s = open(s, 1, 0, 0);
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    expect(s.scores).toEqual([0, 200]);
    s = reduce(s, { type: 'continue' });
    expect(s.turn).toBe(0);
  });

  it('steal the turn is not allowed after the opponent declared double points', () => {
    let s = withLoadout(['double', 'timeCut', 'removeTwo'], ['stealTurn', 'double', 'timeCut']);
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    expect(canUseLifeline(s, 1).stealTurn).toBe(false);
  });

  it('swap replaces the question and restarts the timer', () => {
    let s = open(withLoadout(['swap', 'double', 'timeCut']), 0, 0, 1);
    const replacement: Question = {
      ...q('history', 400),
      id: 'history-400-new',
      question: 'جديد؟',
    };
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'swap', now: T0 + 24_000, replacement });
    expect(s.columns[0].tiles[1].question.id).toBe('history-400-new');
    expect(s.active).toMatchObject({ deadline: T0 + 54_000, stageStart: T0 + 24_000, hidden: [] });
  });

  it('swap rejects a replacement of another category, value, or already on the board', () => {
    const s = open(withLoadout(['swap', 'double', 'timeCut']), 0, 0, 1);
    const bad = (r: Question) =>
      reduce(s, { type: 'useLifeline', seat: 0, kind: 'swap', now: T0, replacement: r });
    expect(bad({ ...q('sport', 400), id: 'x1' })).toBe(s);
    expect(bad({ ...q('history', 600), id: 'x2' })).toBe(s);
    expect(bad(q('history', 200))).toBe(s); // already on the board
    expect(reduce(s, { type: 'useLifeline', seat: 0, kind: 'swap', now: T0 })).toBe(s);
  });
});
