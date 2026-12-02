import { audio } from './sound';

/** Background music tracks, synthesized (no audio files). */
export type MusicTrack = 'upbeat' | 'calm';

interface Track {
  bpm: number;
  /** One chord per bar: MIDI note numbers of the chord tones. */
  chords: number[][];
  /** Bars each chord lasts. */
  barsPerChord: number;
  /** Eighth-note arpeggio pattern as indexes into the chord (null = rest). */
  arp: (number | null)[];
  /** Bass hits on these eighth-notes of the bar. */
  bass: number[];
  /** Hi-hat on these eighth-notes of the bar. */
  hat: number[];
  /** Sustained pad under each chord. */
  pad: boolean;
  arpWave: OscillatorType;
  arpGain: number;
}

// MIDI helpers: C4 = 60
const C = [60, 64, 67];
const G = [55, 59, 62, 67];
const Am = [57, 60, 64];
const F = [53, 57, 60, 65];

const TRACKS: Record<MusicTrack, Track> = {
  // light quiz-show beat: I–V–vi–IV
  upbeat: {
    bpm: 112,
    chords: [C, G, Am, F],
    barsPerChord: 1,
    arp: [0, 1, 2, 1, 0, 2, 1, 2],
    bass: [0, 3, 4, 6],
    hat: [1, 3, 5, 7],
    pad: false,
    arpWave: 'triangle',
    arpGain: 0.32,
  },
  // slow warm chords: vi–IV–I–V
  calm: {
    bpm: 70,
    chords: [Am, F, C, G],
    barsPerChord: 2,
    arp: [0, null, null, 2, null, null, 1, null],
    bass: [0],
    hat: [],
    pad: true,
    arpWave: 'sine',
    arpGain: 0.22,
  },
};

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

let timer: ReturnType<typeof setInterval> | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let current: MusicTrack | null = null;
let step = 0; // eighth-notes since start
let nextTime = 0;

export const isMusicPlaying = () => timer !== null;
export const playingTrack = () => current;

function mark() {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.music = isMusicPlaying() ? (current ?? 'on') : 'off';
  }
}

function note(
  ac: AudioContext,
  out: AudioNode,
  f: number,
  t: number,
  dur: number,
  wave: OscillatorType,
  gain: number,
) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  if (dur > 1) {
    // long pad notes: soft attack, hold, then release into the next chord (no gap)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.4);
    g.gain.setValueAtTime(gain, t + dur - 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
  } else {
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.5);
}

function hat(ac: AudioContext, out: AudioNode, t: number) {
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = noise;
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  src.connect(hp).connect(g).connect(out);
  src.start(t);
}

/** Schedule one eighth-note of the track at time `t`. */
function scheduleStep(ac: AudioContext, out: AudioNode, tr: Track, n: number, t: number) {
  const eighth = 60 / tr.bpm / 2;
  const inBar = n % 8;
  const bar = Math.floor(n / 8);
  const chord = tr.chords[Math.floor(bar / tr.barsPerChord) % tr.chords.length];
  if (tr.pad && inBar === 0 && bar % tr.barsPerChord === 0) {
    const len = eighth * 8 * tr.barsPerChord;
    for (const m of chord) {
      note(ac, out, freq(m) * 0.998, t, len, 'sine', 0.06);
      note(ac, out, freq(m) * 1.003, t, len, 'sine', 0.05);
    }
  }
  const a = tr.arp[inBar];
  if (a !== null)
    note(ac, out, freq(chord[a % chord.length] + 12), t, eighth * 1.6, tr.arpWave, tr.arpGain);
  if (tr.bass.includes(inBar))
    note(ac, out, freq(chord[0] - 24), t, eighth * 1.8, 'triangle', 0.45);
  if (tr.hat.includes(inBar)) hat(ac, out, t);
}

/** Start (or switch to) a track. Needs a prior user gesture for audio to be audible. */
export function startMusic(track: MusicTrack = 'upbeat'): void {
  if (timer && current === track) return;
  if (timer) stopMusic(true);
  const ac = audio();
  if (!ac) return;
  const tr = TRACKS[track];
  master = ac.createGain();
  master.gain.setValueAtTime(0.0001, ac.currentTime);
  master.gain.exponentialRampToValueAtTime(0.045, ac.currentTime + 1);
  master.connect(ac.destination);
  current = track;
  step = 0;
  nextTime = ac.currentTime + 0.05;
  const out = master;
  const eighth = 60 / tr.bpm / 2;
  // look-ahead scheduler: keeps the beat steady even if the page is busy
  timer = setInterval(() => {
    while (nextTime < ac.currentTime + 0.2) {
      scheduleStep(ac, out, tr, step, nextTime);
      step++;
      nextTime += eighth;
    }
  }, 50);
  mark();
}

export function stopMusic(immediate = false): void {
  if (timer) clearInterval(timer);
  timer = null;
  const ac = audio();
  if (ac && master) {
    const m = master;
    const fade = immediate ? 0.15 : 0.8;
    m.gain.cancelScheduledValues(ac.currentTime);
    m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), ac.currentTime);
    m.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + fade);
    setTimeout(() => m.disconnect(), fade * 1000 + 100);
  }
  master = null;
  current = null;
  mark();
}
