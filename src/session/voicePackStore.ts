import { packKey, parsePack, parsePackKey, type PackClip, type VoicePack } from './voicePack';

/** The imported voice pack, kept in IndexedDB on this device only. */
let current: VoicePack | null = null;
const listeners = new Set<(p: VoicePack | null) => void>();

const DB = 'maydan-voice';
const STORE = 'packs';
const KEY = 'current';

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise<T>((resolve, reject) => {
    const req = run(d.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  }).finally(() => d.close());
}

function set(p: VoicePack | null) {
  current = p;
  for (const fn of listeners) fn(p);
}

export const currentPack = (): VoicePack | null => current;

export function subscribePack(fn: (p: VoicePack | null) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Load the stored pack at startup; a missing or broken store just means no pack. */
export async function initVoicePack(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const p = await tx<VoicePack | undefined>('readonly', (s) => s.get(KEY));
    if (p) set(p);
  } catch {
    // no pack
  }
}

/** Parse and store a pack file. Throws VoicePackError for a bad pack. */
export async function importPack(file: Blob): Promise<VoicePack> {
  const p = parsePack(new Uint8Array(await file.arrayBuffer()));
  await tx('readwrite', (s) => s.put(p, KEY));
  set(p);
  return p;
}

export async function removePack(): Promise<void> {
  await tx('readwrite', (s) => s.delete(KEY));
  set(null);
}

/** For tests: use a pack without storage. */
export function setPackForTest(p: VoicePack | null): void {
  set(p);
}

/** The clip behind a pack key, if it belongs to this device's pack. */
export function packClip(key: string): PackClip | null {
  const k = parsePackKey(key);
  if (!k || !current || current.id !== k.packId) return null;
  return current.clips.find((c) => c.id === k.clipId) ?? null;
}

export { packKey };
