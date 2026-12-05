import { parsePackKey } from '../session/voicePack';
import { currentPack, packClip, subscribePack } from '../session/voicePackStore';
import { VOICE_LINES, voiceLine, type VoiceLine } from '../session/voiceLines';
import { currentStreak, type GameState, type Lifelines } from '../game';

export type SoundKind =
  | 'correct'
  | 'wrong'
  | 'steal'
  | 'tick'
  | 'end'
  | 'open'
  | 'golden'
  | 'lifeline'
  | 'turn'
  | 'react'
  | 'streak'
  // Saudi Hand
  | 'cardDraw'
  | 'cardMeld'
  | 'cardDiscard'
  | 'cardPlace'
  | 'cardShuffle'
  | 'cardDeal'
  | 'reject'
  | 'roundWin'
  | 'roundLose'
  | 'handWin'
  // U
  | 'uHit'
  | 'uCall'
  // إنسان حيوان
  | 'wLetter'
  | 'wStop';

/** Streak length from which a streak is celebrated. */
export const STREAK_MIN = 3;

const usedCount = (l: Lifelines) => Number(l.removeTwo) + Number(l.double) + Number(l.timeCut);

/** Which sounds a change from `prev` to `next` should play (same on both devices). */
export function soundEvents(prev: GameState | null, next: GameState): SoundKind[] {
  if (!prev || prev === next) return [];
  const out: SoundKind[] = [];
  if (prev.phase === 'board' && next.phase === 'question' && next.active) {
    const tile = next.columns[next.active.col].tiles[next.active.row];
    out.push(tile.golden ? 'golden' : 'open');
  }
  if (
    usedCount(next.used[0]) + usedCount(next.used[1]) >
    usedCount(prev.used[0]) + usedCount(prev.used[1])
  ) {
    out.push('lifeline');
  }
  if (prev.active?.stage === 'answer' && next.active?.stage === 'steal') out.push('steal');
  if (next.phase === 'reveal' && prev.phase !== 'reveal' && next.reveal) {
    const by = next.reveal.scoredBy;
    out.push(by === null ? 'wrong' : 'correct');
    if (by !== null && currentStreak(next, by) >= STREAK_MIN) out.push('streak');
  }
  if (prev.phase === 'reveal' && next.phase === 'board') out.push('turn');
  if (next.phase === 'ended' && prev.phase !== 'ended') out.push('end');
  return out;
}

let ctx: AudioContext | null = null;

export function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  // iPhone: play game sounds even with the silent switch on (Safari 17+)
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session && session.type !== 'playback') session.type = 'playback';
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers only allow audio after a user gesture: call this from the first tap. */
export function unlockAudio(): void {
  const ac = audio();
  if (!ac) return;
  loadReactionClips(ac);
  for (const f of CARD_FILES) void voiceClip(ac, `cards/${f}`).then((b) => b && decoded.set(f, b));
  for (const l of VOICE_LINES) void voiceClip(ac, l.file);
}

/** Voice-line clips by file, decoded on first use. */
const voiceClips = new Map<string, Promise<AudioBuffer | null>>();

function voiceClip(ac: AudioContext, file: string): Promise<AudioBuffer | null> {
  let p = voiceClips.get(file);
  if (!p) {
    const base = import.meta.env.BASE_URL ?? '/';
    p =
      typeof fetch === 'undefined'
        ? Promise.resolve(null)
        : fetch(`${base}sounds/${file}.mp3`)
            .then((res) =>
              res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status))),
            )
            .then((data) => ac.decodeAudioData(data))
            .catch(() => {
              voiceClips.delete(file); // try again next time
              return null;
            });
    voiceClips.set(file, p);
  }
  return p;
}

/** Voices never overlap: each starts at least this long after the previous one. */
export const VOICE_SPACING_MS = 2500;
let voiceFreeAt = 0;

/** When the next voice may start (ms from now), or -1 if the queue is already too long. */
export function voiceSlot(now = Date.now()): number {
  const start = Math.max(now, voiceFreeAt);
  if (start - now > VOICE_SPACING_MS * 2) return -1;
  voiceFreeAt = start + VOICE_SPACING_MS;
  return start - now;
}

/** Play a voice clip in its slot; one still loading plays if it arrives within 1.5 s. */
function playQueued(ac: AudioContext, clip: Promise<AudioBuffer | null>): void {
  const asked = Date.now();
  const wait = voiceSlot(asked);
  if (wait < 0) return;
  void clip.then((buf) => {
    const late = Date.now() - asked;
    if (!buf || late - wait > 1500) return;
    setTimeout(() => playClip(ac, buf), Math.max(0, wait - late));
  });
}

/** The «واحدة!» call: a recorded voice in its slot, or two rising notes while it is not available. */
function playCall(ac: AudioContext): void {
  const wait = voiceSlot();
  if (wait < 0) return;
  void voiceClip(ac, 'u/wahida').then((buf) =>
    setTimeout(() => {
      if (buf) return playClip(ac, buf);
      tone(ac, 660, 0, 0.14, 'triangle', 0.16);
      tone(ac, 990, 0.13, 0.22, 'triangle', 0.16);
    }, wait),
  );
}

function playVoice(ac: AudioContext, line: VoiceLine): void {
  playQueued(ac, voiceClip(ac, line.file));
}

/** Recorded reaction clips (public/sounds), decoded once and kept in memory. */
const clips = new Map<ReactionSound, AudioBuffer>();
let clipsRequested = false;

function loadReactionClips(ac: AudioContext): void {
  if (clipsRequested || typeof fetch === 'undefined') return;
  clipsRequested = true;
  const base = import.meta.env.BASE_URL ?? '/';
  for (const kind of REACTION_KINDS) {
    fetch(`${base}sounds/${kind}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status)))))
      .then((data) => ac.decodeAudioData(data))
      .then((buf) => clips.set(kind, buf))
      .catch(() => {
        // keep the synthesized sound for this reaction
      });
  }
}

function playClip(ac: AudioContext, buf: AudioBuffer): void {
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = 0.9;
  src.connect(g).connect(ac.destination);
  src.start();
}

export function tone(
  ac: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  gain = 0.18,
) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  g.gain.setValueAtTime(0.0001, ac.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

/** Recorded card sounds (public/sounds/cards). */
const CARD_FILES = ['draw', 'place', 'shuffle'] as const;
type CardFile = (typeof CARD_FILES)[number];
/** When each dealt card lands: matches the deal motion (320 ms flight, 45 ms apart). */
const DEAL_AT = Array.from({ length: 15 }, (_, i) => 0.3 + i * 0.045);
const CARD_SOUND: Partial<Record<SoundKind, { file: CardFile; at: number[]; gain?: number }>> = {
  cardDraw: { file: 'draw', at: [0] },
  cardDiscard: { file: 'place', at: [0] },
  cardPlace: { file: 'place', at: [0] },
  cardMeld: { file: 'place', at: [0, 0.09, 0.18] },
  cardShuffle: { file: 'shuffle', at: [0], gain: 0.6 },
  cardDeal: { file: 'place', at: DEAL_AT, gain: 0.5 },
};

/** Play a recorded card sound, or the synthesized stand-in until it has loaded. */
function playCard(ac: AudioContext, kind: SoundKind): boolean {
  const c = CARD_SOUND[kind];
  if (!c) return false;
  const buf = decoded.get(c.file);
  if (!buf) {
    void voiceClip(ac, `cards/${c.file}`).then((b) => b && decoded.set(c.file, b));
    return false;
  }
  for (const t of c.at) {
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.94 + Math.random() * 0.12; // no two cards sound the same
    const g = ac.createGain();
    g.gain.value = c.gain ?? 0.8;
    src.connect(g).connect(ac.destination);
    src.start(ac.currentTime + t);
  }
  return true;
}
const decoded = new Map<CardFile, AudioBuffer>();

/** Short synthesized effects: no audio files, so they work offline and in the APK.
 * For 'tick', `secondsLeft` raises the pitch as time runs out. */
export function playSound(kind: SoundKind, secondsLeft = 5): void {
  const ac = audio();
  if (!ac) return;
  if (playCard(ac, kind)) return;
  switch (kind) {
    case 'correct':
      tone(ac, 660, 0, 0.15, 'triangle');
      tone(ac, 880, 0.12, 0.25, 'triangle');
      break;
    case 'wrong':
      tone(ac, 220, 0, 0.35, 'sawtooth', 0.1);
      break;
    case 'steal':
      tone(ac, 520, 0, 0.12, 'square', 0.08);
      tone(ac, 520, 0.16, 0.12, 'square', 0.08);
      break;
    case 'tick':
      // 5 s left -> 800 Hz, 1 s left -> 1280 Hz
      tone(ac, 800 + (5 - Math.min(5, Math.max(1, secondsLeft))) * 120, 0, 0.05, 'sine', 0.08);
      break;
    case 'open':
      tone(ac, 440, 0, 0.08, 'sine', 0.08);
      tone(ac, 660, 0.05, 0.1, 'sine', 0.07);
      break;
    case 'golden':
      [784, 988, 1175, 1568].forEach((f, i) => tone(ac, f, i * 0.07, 0.25, 'triangle', 0.12));
      break;
    case 'lifeline':
      tone(ac, 600, 0, 0.12, 'sine', 0.1);
      tone(ac, 900, 0.08, 0.18, 'sine', 0.09);
      break;
    case 'turn':
      tone(ac, 520, 0, 0.06, 'triangle', 0.06);
      break;
    case 'react':
      tone(ac, 1200, 0, 0.04, 'sine', 0.06);
      break;
    case 'streak':
      [660, 880, 1100].forEach((f, i) => tone(ac, f, 0.3 + i * 0.08, 0.14, 'square', 0.05));
      break;
    case 'end':
      [523, 659, 784, 1047].forEach((f, i) => tone(ac, f, i * 0.13, 0.3, 'triangle'));
      break;
    case 'cardDraw':
      // a card sliding off the pile
      burst(ac, 0, 0.09, 'bandpass', 2400, 0.35, 1200);
      break;
    case 'cardMeld':
      [0, 0.06, 0.12].forEach((t) => burst(ac, t, 0.05, 'highpass', 2600, 0.4));
      tone(ac, 700, 0.1, 0.12, 'triangle', 0.06);
      break;
    case 'cardDiscard':
    case 'cardPlace':
      burst(ac, 0, 0.07, 'lowpass', 1400, 0.5);
      break;
    case 'cardDeal':
      DEAL_AT.forEach((t) => burst(ac, t, 0.05, 'lowpass', 1400, 0.3));
      break;
    case 'cardShuffle':
      for (let i = 0; i < 10; i++) burst(ac, i * 0.05, 0.05, 'bandpass', 2600, 0.25);
      break;
    case 'reject':
      tone(ac, 300, 0, 0.1, 'square', 0.06);
      tone(ac, 220, 0.1, 0.16, 'square', 0.06);
      break;
    case 'roundWin':
      [523, 659, 784].forEach((f, i) => tone(ac, f, i * 0.1, 0.22, 'triangle'));
      break;
    case 'roundLose':
      [392, 330, 262].forEach((f, i) => tone(ac, f, i * 0.12, 0.25, 'sine', 0.1));
      break;
    case 'uHit':
      // +2 or +4 lands: a heavy thud and the cards slapping down
      tone(ac, 110, 0, 0.28, 'sine', 0.3);
      tone(ac, 82, 0.05, 0.3, 'triangle', 0.18);
      [0.04, 0.12, 0.2].forEach((t) => burst(ac, t, 0.06, 'lowpass', 1100, 0.55));
      break;
    case 'uCall':
      playCall(ac);
      break;
    case 'wLetter':
      // a quick drum roll, then the letter pops up
      for (let i = 0; i < 8; i++) burst(ac, i * 0.045, 0.04, 'lowpass', 900, 0.35);
      [523, 784, 1047].forEach((f, i) => tone(ac, f, 0.38 + i * 0.07, 0.2, 'triangle'));
      break;
    case 'wStop':
      // «ستوب!»: a referee's whistle and a hit
      tone(ac, 2100, 0, 0.18, 'square', 0.08);
      tone(ac, 2300, 0.2, 0.32, 'square', 0.08);
      tone(ac, 120, 0, 0.3, 'sine', 0.3);
      burst(ac, 0, 0.12, 'lowpass', 1200, 0.6);
      break;
    case 'handWin':
      // «هاند»: a bigger fanfare
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(ac, f, i * 0.08, 0.3, 'triangle'));
      [0.5, 0.62, 0.74].forEach((t) => burst(ac, t, 0.06, 'highpass', 3000, 0.4));
      break;
  }
}

// ---------------------------------------------------------------------------
// Reaction sounds: each emoji has its own synthesized sound.

export type ReactionSound = 'clap' | 'laugh' | 'ooh' | 'whoosh' | 'sad' | 'hmm';

const REACTION_SOUNDS: Record<string, ReactionSound> = {
  '👏': 'clap',
  '😂': 'laugh',
  '😮': 'ooh',
  '🔥': 'whoosh',
  '😢': 'sad',
  '🤔': 'hmm',
};

/** Which sound a reaction emoji plays (null for unknown emoji). */
/** Every reaction sound, matching the files in public/sounds. */
export const REACTION_KINDS: readonly ReactionSound[] = [
  'clap',
  'laugh',
  'ooh',
  'whoosh',
  'sad',
  'hmm',
];

export const reactionSound = (emoji: string): ReactionSound | null =>
  REACTION_SOUNDS[emoji] ?? null;

let noiseBuf: AudioBuffer | null = null;
function noise(ac: AudioContext): AudioBuffer {
  if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) {
    noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < d.length; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
  }
  return noiseBuf;
}

/** A burst of filtered noise. */
function burst(
  ac: AudioContext,
  start: number,
  dur: number,
  type: BiquadFilterType,
  freq: number,
  gain: number,
  sweepTo?: number,
) {
  const t = ac.currentTime + start;
  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = 1.2;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.01, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/** A tone gliding from `from` to `to` Hz, with optional vibrato. */
function glide(
  ac: AudioContext,
  start: number,
  dur: number,
  from: number,
  to: number,
  wave: OscillatorType,
  gain: number,
  vibrato = 0,
) {
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (vibrato) {
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    lfo.frequency.value = 6;
    depth.gain.value = vibrato;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
  }
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.04);
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** Decoded pack clips, per pack key; dropped when the pack changes. */
let packBuffers = new Map<string, Promise<AudioBuffer | null>>();
subscribePack(() => {
  packBuffers = new Map();
});

function packBuffer(ac: AudioContext, key: string): Promise<AudioBuffer | null> | null {
  const clip = packClip(key);
  const bytes = clip && currentPack()?.audio[clip.id];
  if (!bytes) return null;
  let p = packBuffers.get(key);
  if (!p) {
    // decodeAudioData detaches its buffer, so hand it a copy
    p = ac.decodeAudioData(bytes.slice().buffer).catch(() => null);
    packBuffers.set(key, p);
  }
  return p;
}

/**
 * Play the sound for a reaction. A voice pack clip plays from this device's
 * pack; without the pack, `icon` picks a stand-in sound.
 */
export function playReaction(emoji: string, icon?: string): void {
  if (parsePackKey(emoji)) {
    const ac = audio();
    const p = ac && packBuffer(ac, emoji);
    if (!ac) return;
    if (!p) return playReaction(icon && reactionSound(icon) ? icon : '😮');
    playQueued(ac, p);
    return;
  }
  const line = voiceLine(emoji);
  if (line) {
    const ac = audio();
    if (ac) playVoice(ac, line);
    return;
  }
  const kind = reactionSound(emoji);
  const ac = audio();
  if (!kind || !ac) return;
  loadReactionClips(ac);
  const clip = clips.get(kind);
  if (clip) return playClip(ac, clip);
  switch (kind) {
    case 'clap':
      // a small round of applause: several sharp hand claps
      [0, 0.13, 0.24, 0.38, 0.47, 0.6].forEach((s, i) =>
        burst(ac, s, 0.07, 'bandpass', 1400 + (i % 3) * 300, 1),
      );
      break;
    case 'laugh':
      // "ha-ha-ha-ha", each a little lower
      [520, 480, 450, 420].forEach((f, i) =>
        glide(ac, i * 0.13, 0.09, f, f * 0.92, 'sawtooth', 0.14),
      );
      break;
    case 'ooh':
      // rising, impressed "ooooh"
      glide(ac, 0, 0.55, 260, 520, 'sine', 0.16, 8);
      break;
    case 'whoosh':
      // a fiery sweep
      burst(ac, 0, 0.45, 'bandpass', 300, 1, 3500);
      glide(ac, 0.05, 0.35, 180, 90, 'sawtooth', 0.08);
      break;
    case 'sad':
      // "wah-wah": two falling notes
      glide(ac, 0, 0.32, 392, 330, 'triangle', 0.14, 5);
      glide(ac, 0.36, 0.55, 330, 247, 'triangle', 0.14, 7);
      break;
    case 'hmm':
      // a low thoughtful hum that dips and rises
      glide(ac, 0, 0.3, 200, 170, 'sine', 0.15);
      glide(ac, 0.28, 0.35, 170, 210, 'sine', 0.15);
      break;
  }
}
