import { strFromU8, unzipSync } from 'fflate';

/**
 * A voice pack is a zip the player imports on their own device: a
 * `manifest.json` plus audio files. Packs never ship with the app; they
 * stay in the device's storage. In a match a clip is sent as
 * `p:<packId>/<clipId>` with its emoji and label, so a player without the
 * pack still sees the bubble (and hears a stand-in sound).
 */
export interface PackClip {
  id: string;
  emoji: string;
  label: string;
  /** Path of the audio file inside the zip. */
  file: string;
}

export interface VoicePack {
  id: string;
  name: string;
  clips: PackClip[];
  /** Audio bytes per clip id. */
  audio: Record<string, Uint8Array>;
}

export const MAX_CLIPS = 64;
export const MAX_LABEL = 40;
export const MAX_EMOJI = 8;
export const MAX_CLIP_BYTES = 1024 * 1024;
export const MAX_PACK_BYTES = 24 * 1024 * 1024;

const ID = /^[a-z0-9-]{1,32}$/;
const KEY = /^p:([a-z0-9-]{1,32})\/([a-z0-9-]{1,32})$/;

export type PackError = 'too_big' | 'not_zip' | 'no_manifest' | 'bad_manifest' | 'missing_audio';

export class VoicePackError extends Error {
  constructor(public code: PackError) {
    super(code);
  }
}

/** Trim a label or emoji from a manifest or the network; null if unusable. */
export function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  // drop control characters; text is rendered as text, never as HTML
  // eslint-disable-next-line no-control-regex
  const s = v.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!s || [...s].length > max) return null;
  return s;
}

/** Read and check a pack zip. Throws VoicePackError. */
export function parsePack(zip: Uint8Array): VoicePack {
  if (zip.byteLength > MAX_PACK_BYTES) throw new VoicePackError('too_big');
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(zip);
  } catch {
    throw new VoicePackError('not_zip');
  }
  // allow the files to sit in one top-level folder (re-zipped by hand)
  const manifestPath = Object.keys(files).find((p) => /^([^/]+\/)?manifest\.json$/.test(p));
  if (!manifestPath) throw new VoicePackError('no_manifest');
  const root = manifestPath.slice(0, -'manifest.json'.length);
  let m: unknown;
  try {
    m = JSON.parse(strFromU8(files[manifestPath]));
  } catch {
    throw new VoicePackError('bad_manifest');
  }
  const man = m as { id?: unknown; name?: unknown; clips?: unknown };
  const id = typeof man.id === 'string' && ID.test(man.id) ? man.id : null;
  const name = cleanText(man.name, MAX_LABEL);
  if (!id || !name || !Array.isArray(man.clips) || !man.clips.length) {
    throw new VoicePackError('bad_manifest');
  }
  if (man.clips.length > MAX_CLIPS) throw new VoicePackError('bad_manifest');
  const clips: PackClip[] = [];
  const audio: Record<string, Uint8Array> = {};
  for (const raw of man.clips as Record<string, unknown>[]) {
    const cid = typeof raw?.id === 'string' && ID.test(raw.id) ? raw.id : null;
    const emoji = cleanText(raw?.emoji, MAX_EMOJI);
    const label = cleanText(raw?.label, MAX_LABEL);
    const file = typeof raw?.file === 'string' ? raw.file : null;
    if (!cid || !emoji || !label || !file || audio[cid]) throw new VoicePackError('bad_manifest');
    const bytes = files[root + file];
    if (!bytes || !bytes.byteLength || bytes.byteLength > MAX_CLIP_BYTES) {
      throw new VoicePackError('missing_audio');
    }
    clips.push({ id: cid, emoji, label, file });
    audio[cid] = bytes;
  }
  return { id, name, clips, audio };
}

export const packKey = (packId: string, clipId: string): string => `p:${packId}/${clipId}`;

/** The pack and clip ids behind a reaction key, or null if it is not a pack key. */
export function parsePackKey(key: string): { packId: string; clipId: string } | null {
  const m = KEY.exec(key);
  return m ? { packId: m[1], clipId: m[2] } : null;
}
