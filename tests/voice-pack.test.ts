import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { packKey, parsePack, parsePackKey, VoicePackError } from '../src/session/voicePack';
import { isReaction } from '../src/session/online';

const manifest = (over: object = {}) =>
  strToU8(
    JSON.stringify({
      id: 'my-pack',
      name: 'حزمتي',
      version: 1,
      clips: [
        { id: 'a', emoji: '😂', label: 'ضحكة', file: 'a.mp3' },
        { id: 'b', emoji: '👋', label: 'باي', file: 'clips/b.mp3' },
      ],
      ...over,
    }),
  );
const audio = { 'a.mp3': new Uint8Array([1, 2]), 'clips/b.mp3': new Uint8Array([3]) };
const code = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return (e as VoicePackError).code;
  }
  return 'ok';
};

describe('voice packs', () => {
  it('reads a pack zip, at the root or inside one folder', () => {
    const p = parsePack(zipSync({ 'manifest.json': manifest(), ...audio }));
    expect(p.id).toBe('my-pack');
    expect(p.clips.map((c) => c.id)).toEqual(['a', 'b']);
    expect([...p.audio.b]).toEqual([3]);
    const nested = parsePack(
      zipSync({
        'pack/manifest.json': manifest(),
        'pack/a.mp3': audio['a.mp3'],
        'pack/clips/b.mp3': audio['clips/b.mp3'],
      }),
    );
    expect(nested.clips).toHaveLength(2);
  });

  it('rejects broken packs', () => {
    expect(code(() => parsePack(new Uint8Array([1, 2, 3])))).toBe('not_zip');
    expect(code(() => parsePack(zipSync({ 'a.mp3': audio['a.mp3'] })))).toBe('no_manifest');
    expect(code(() => parsePack(zipSync({ 'manifest.json': strToU8('{') })))).toBe('bad_manifest');
    expect(
      code(() => parsePack(zipSync({ 'manifest.json': manifest({ id: 'Bad Id' }), ...audio }))),
    ).toBe('bad_manifest');
    expect(code(() => parsePack(zipSync({ 'manifest.json': manifest() })))).toBe('missing_audio');
    const long = manifest({
      clips: [{ id: 'a', emoji: '😂', label: 'x'.repeat(41), file: 'a.mp3' }],
    });
    expect(code(() => parsePack(zipSync({ 'manifest.json': long, ...audio })))).toBe(
      'bad_manifest',
    );
  });

  it('builds and checks reaction keys', () => {
    expect(packKey('my-pack', 'a')).toBe('p:my-pack/a');
    expect(parsePackKey('p:my-pack/a')).toEqual({ packId: 'my-pack', clipId: 'a' });
    expect(parsePackKey('p:../x')).toBeNull();
    expect(parsePackKey('p:my-pack/a<b')).toBeNull();
    expect(isReaction('p:my-pack/a')).toBe(true);
    expect(isReaction('p:my pack/a')).toBe(false);
  });
});
