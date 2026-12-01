import type { GameState } from '../game';

export type SoundKind = 'correct' | 'wrong' | 'steal' | 'tick' | 'end';

/** Which sounds a change from `prev` to `next` should play (same on both devices). */
export function soundEvents(prev: GameState | null, next: GameState): SoundKind[] {
  if (!prev || prev === next) return [];
  const out: SoundKind[] = [];
  if (prev.active?.stage === 'answer' && next.active?.stage === 'steal') out.push('steal');
  if (next.phase === 'reveal' && prev.phase !== 'reveal' && next.reveal) {
    out.push(next.reveal.scoredBy === null ? 'wrong' : 'correct');
  }
  if (next.phase === 'ended' && prev.phase !== 'ended') out.push('end');
  return out;
}

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers only allow audio after a user gesture: call this from the first tap. */
export function unlockAudio(): void {
  audio();
}

function tone(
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

/** Short synthesized effects: no audio files, so they work offline and in the APK. */
export function playSound(kind: SoundKind): void {
  const ac = audio();
  if (!ac) return;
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
      tone(ac, 1000, 0, 0.05, 'sine', 0.08);
      break;
    case 'end':
      [523, 659, 784, 1047].forEach((f, i) => tone(ac, f, i * 0.13, 0.3, 'triangle'));
      break;
  }
}
