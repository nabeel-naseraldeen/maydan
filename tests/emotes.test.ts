import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isReaction, REACTIONS, STICKERS } from '../src/session/reactions';
import { VOICE_LINES } from '../src/session/voiceLines';
import { emoteFile } from '../src/ui/screens/Emote';

describe('picture reactions', () => {
  it('names files by code point without the variation selector', () => {
    expect(emoteFile('😂')).toBe('1f602');
    expect(emoteFile('⚽️')).toBe('26bd');
  });

  it('has a picture for every emoji the app shows', () => {
    const all = [
      ...REACTIONS,
      ...STICKERS,
      ...VOICE_LINES.map((l) => l.emoji),
      '🤖',
      '🎙️',
      '🧠',
      '🃏',
    ];
    const missing = all.filter((e) => !existsSync(`public/emotes/${emoteFile(e)}.webp`));
    expect(missing).toEqual([]);
  });

  it('accepts stickers as reactions', () => {
    for (const s of STICKERS) expect(isReaction(s)).toBe(true);
    expect(isReaction('🍕')).toBe(false);
  });
});
