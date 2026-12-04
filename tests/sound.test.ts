import { describe, expect, it } from 'vitest';
import { reduce } from '../src/game';
import { soundEvents } from '../src/ui/sound';
import { T0, boardGame } from './helpers';

describe('sound events', () => {
  it('plays the correct sound when a right answer is revealed', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    const next = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(soundEvents(s, next)).toEqual(['correct']);
  });

  it('plays the steal sound on a wrong answer, then wrong when the steal fails', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    const steal = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    expect(soundEvents(s, steal)).toEqual(['steal']);
    const failed = reduce(steal, { type: 'answer', seat: 1, option: 2, now: T0 });
    expect(soundEvents(steal, failed)).toEqual(['wrong']);
  });

  it('is silent for unchanged state and the first state seen', () => {
    const s = boardGame();
    expect(soundEvents(s, s)).toEqual([]);
    expect(soundEvents(null, s)).toEqual([]);
  });
});

describe('more sound events', () => {
  it('plays the open sound for a normal tile and the golden sound for the golden tile', () => {
    const s = boardGame();
    const opened = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(soundEvents(s, opened)).toEqual(['open']);
    const golden = {
      ...s,
      columns: s.columns.map((c, ci) =>
        ci === 0
          ? { ...c, tiles: c.tiles.map((t, ri) => (ri === 0 ? { ...t, golden: true } : t)) }
          : c,
      ),
    };
    const goldenOpened = reduce(golden, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(soundEvents(golden, goldenOpened)).toEqual(['golden']);
  });

  it('plays the lifeline sound when one is used', () => {
    const s = boardGame();
    const next = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    expect(soundEvents(s, next)).toEqual(['lifeline']);
  });

  it('plays the turn sound when the board comes back after a reveal', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    const next = reduce(s, { type: 'continue' });
    expect(soundEvents(s, next)).toEqual(['turn']);
  });

  it('adds the streak sound from the third correct answer in a row', () => {
    let s = boardGame();
    // seat 0 answers its own tiles; seat 1 answers wrong and seat 0 steals: 3 correct for seat 0
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 0, now: T0 });
    const before = s;
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(soundEvents(before, s)).toEqual(['correct']);
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    const third = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(soundEvents(s, third)).toEqual(['correct', 'streak']);
  });
});

describe('reaction sounds', () => {
  it('each reaction has its own sound', async () => {
    const { reactionSound } = await import('../src/ui/sound');
    const { REACTIONS } = await import('../src/session/online');
    const sounds = REACTIONS.map((e) => reactionSound(e));
    expect(sounds).toEqual(['clap', 'laugh', 'ooh', 'whoosh', 'sad', 'hmm']);
    expect(new Set(sounds).size).toBe(REACTIONS.length);
    expect(reactionSound('🍕')).toBeNull();
  });
});

describe('recorded reaction clips', () => {
  it('has a file in public/sounds for every reaction sound', async () => {
    const { existsSync } = await import('node:fs');
    const { REACTION_KINDS } = await import('../src/ui/sound');
    for (const kind of REACTION_KINDS) expect(existsSync(`public/sounds/${kind}.mp3`)).toBe(true);
  });
});

describe('voice lines', () => {
  it('has a clip for every line, with unique ids and emojis', async () => {
    const { existsSync } = await import('node:fs');
    const { VOICE_LINES, voiceKey, voiceLine } = await import('../src/session/voiceLines');
    expect(new Set(VOICE_LINES.map((l) => l.id)).size).toBe(VOICE_LINES.length);
    expect(new Set(VOICE_LINES.map((l) => l.emoji)).size).toBe(VOICE_LINES.length);
    for (const l of VOICE_LINES) {
      expect(existsSync(`public/sounds/${l.file}.mp3`)).toBe(true);
      expect(voiceLine(voiceKey(l.id))).toBe(l);
    }
    expect(voiceLine('👏')).toBeNull();
  });
});
