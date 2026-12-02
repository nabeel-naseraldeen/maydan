import { describe, expect, it } from 'vitest';
import {
  buildBoard,
  createGame,
  reduce,
  type GameConfig,
  type GameState,
  type Question,
} from '../src/game';
import { checkLive, emptyProgress, finishMatch, type Progress } from '../src/ui/progress';
import { CATS, T0, q } from './helpers';

const mapQ = (c: string, p: 200 | 400 | 600 | 800): Question => ({ ...q(c, p), map: '818' });

/** Play a whole match: seat `winner` answers every tile it opens correctly, the other always wrong. */
function playMatch(opts: {
  config?: GameConfig;
  winner?: 0 | 1 | null;
  golden?: { col: number; row: number };
  maps?: boolean;
  beforeOpen?: (s: GameState, i: number) => GameState;
}): GameState {
  const config = opts.config ?? { perPlayer: 3, tiers: 3, mode: 'classic' };
  const cats = [...CATS, 'x1', 'x2'];
  let s = createGame(cats, ['أنا', 'علي'], config);
  for (let i = 0; i < config.perPlayer * 2; i++) {
    s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: cats[i] });
  }
  s = reduce(s, {
    type: 'setBoard',
    columns: buildBoard(s.picks, opts.maps ? mapQ : q, config.tiers, opts.golden),
  });
  let i = 0;
  for (let col = 0; col < s.columns.length; col++) {
    for (let row = 0; row < config.tiers; row++) {
      if (opts.beforeOpen) s = opts.beforeOpen(s, i);
      const seat = s.turn;
      const right = opts.winner === undefined ? true : opts.winner === seat;
      s = reduce(s, { type: 'openTile', seat, col, row, now: T0 });
      if (config.mode === 'buzzer') {
        s = reduce(s, { type: 'answer', seat, option: right ? 1 : 0, now: T0 });
        if (s.phase === 'question')
          s = reduce(s, { type: 'answer', seat: seat === 0 ? 1 : 0, option: 0, now: T0 });
      } else {
        s = reduce(s, { type: 'answer', seat, option: right ? 1 : 0, now: T0 });
        if (s.phase === 'question')
          s = reduce(s, { type: 'answer', seat: s.active!.answerer!, option: 2, now: T0 });
      }
      s = reduce(s, { type: 'continue' });
      i++;
    }
  }
  return s;
}

const earnedAfter = (s: GameState, p: Progress = emptyProgress(), key = 'K:1') =>
  finishMatch(p, s, 0, key, 1);

describe('achievements', () => {
  it('first match, first win, no-lifeline win and shutout', () => {
    const { earned } = earnedAfter(playMatch({ winner: 0 }));
    expect(earned).toEqual(
      expect.arrayContaining(['first_match', 'first_win', 'no_lifeline_win', 'shutout']),
    );
  });

  it('a lost match gives only the first-match badge', () => {
    const { earned } = earnedAfter(playMatch({ winner: 1 }));
    expect(earned).toEqual(['first_match']);
  });

  it('a streak of five', () => {
    const { earned } = earnedAfter(playMatch({}));
    expect(earned).toContain('streak5');
  });

  it('golden tile answered correctly, celebrated once', () => {
    const s = playMatch({ winner: 0, golden: { col: 0, row: 0 } });
    const first = checkLive(emptyProgress(), s, 0);
    expect(first.earned).toContain('golden');
    expect(checkLive(first.progress, s, 0).earned).not.toContain('golden');
  });

  it('ten map questions answered correctly across matches', () => {
    const one = earnedAfter(playMatch({ winner: 0, maps: true }), emptyProgress(), 'A:1');
    expect(one.progress.counters.mapCorrect).toBe(9);
    expect(one.earned).not.toContain('maps10');
    const two = earnedAfter(playMatch({ winner: 0, maps: true }), one.progress, 'B:1');
    expect(two.earned).toContain('maps10');
  });

  it('five buzzer wins', () => {
    let p = emptyProgress();
    let last: string[] = [];
    for (let m = 0; m < 5; m++) {
      const r = earnedAfter(
        playMatch({ winner: 0, config: { perPlayer: 2, tiers: 3, mode: 'buzzer' } }),
        p,
        `B:${m}`,
      );
      p = r.progress;
      last = r.earned;
    }
    expect(p.counters.buzzerWins).toBe(5);
    expect(last).toContain('buzzer5');
  });

  it('stealing an 800 tile', () => {
    const config: GameConfig = { perPlayer: 2, tiers: 4, mode: 'classic' };
    let s = createGame(CATS, ['أنا', 'علي'], config);
    for (let i = 0; i < 4; i++)
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: CATS[i] });
    s = reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 4) });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 3, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(checkLive(emptyProgress(), s, 0).earned).toContain('steal800');
  });

  it('winning a long match', () => {
    const { earned } = earnedAfter(
      playMatch({ winner: 0, config: { perPlayer: 4, tiers: 3, mode: 'classic' } }),
    );
    expect(earned).toContain('long_win');
  });

  it('all three lifelines in one match', () => {
    const s = playMatch({
      winner: 0,
      beforeOpen: (st, i) => {
        if (i !== 0) return st;
        st = reduce(st, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
        st = reduce(st, { type: 'useLifeline', seat: 0, kind: 'timeCut', now: T0 });
        st = reduce(st, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
        st = reduce(st, { type: 'useLifeline', seat: 0, kind: 'removeTwo', now: T0 });
        st = reduce(st, { type: 'answer', seat: 0, option: 1, now: T0 });
        return reduce(st, { type: 'continue' });
      },
    });
    expect(checkLive(emptyProgress(), s, 0).earned).toContain('all_lifelines');
  });

  it('one hundred correct answers in total', () => {
    let p = emptyProgress();
    let earned: string[] = [];
    for (let m = 0; m < 12 && !earned.includes('correct100'); m++) {
      const r = earnedAfter(playMatch({ winner: 0 }), p, `C:${m}`);
      p = r.progress;
      earned = r.earned;
    }
    expect(earned).toContain('correct100');
    expect(p.counters.correct).toBeGreaterThanOrEqual(100);
  });
});

describe('head-to-head and counting once', () => {
  it('records wins, losses and draws against the opponent name', () => {
    let p = emptyProgress();
    p = earnedAfter(playMatch({ winner: 0 }), p, 'R:1').progress;
    p = earnedAfter(playMatch({ winner: 0 }), p, 'R:2').progress;
    p = earnedAfter(playMatch({ winner: 1 }), p, 'R:3').progress;
    expect(p.h2h['علي']).toEqual({ w: 2, l: 1, d: 0 });
  });

  it('counts the same match only once', () => {
    const s = playMatch({ winner: 0 });
    const once = earnedAfter(s, emptyProgress(), 'Z:1');
    const twice = earnedAfter(s, once.progress, 'Z:1');
    expect(twice.progress).toBe(once.progress);
    expect(twice.earned).toEqual([]);
  });
});

describe('help-option badges follow the chosen set', () => {
  it('using all three chosen options earns the badge, and any use blocks the no-help win', () => {
    const config: GameConfig = { perPlayer: 2, tiers: 3, mode: 'classic', chooseLifelines: true };
    let s = createGame(CATS, ['أنا', 'علي'], config);
    s = reduce(s, {
      type: 'chooseLifelines',
      seat: 0,
      kinds: ['extraTime', 'blockSteal', 'stealTurn'],
    });
    s = reduce(s, { type: 'chooseLifelines', seat: 1, kinds: ['double', 'timeCut', 'removeTwo'] });
    for (let i = 0; i < 4; i++)
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: CATS[i] });
    s = reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 3) });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'extraTime', now: T0 });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'blockSteal', now: T0 });
    expect(checkLive(emptyProgress(), s, 0).earned).not.toContain('all_lifelines');
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'stealTurn', now: T0 });
    expect(checkLive(emptyProgress(), s, 0).earned).toContain('all_lifelines');
  });
});
