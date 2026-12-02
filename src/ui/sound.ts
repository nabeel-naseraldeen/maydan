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
  | 'streak';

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
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers only allow audio after a user gesture: call this from the first tap. */
export function unlockAudio(): void {
  audio();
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

/** Short synthesized effects: no audio files, so they work offline and in the APK.
 * For 'tick', `secondsLeft` raises the pitch as time runs out. */
export function playSound(kind: SoundKind, secondsLeft = 5): void {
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
  }
}
