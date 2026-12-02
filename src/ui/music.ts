import { audio } from './sound';

// A slow, quiet phrase on maqam Hijaz from D, over a soft drone. Synthesized: no audio files.
const D4 = 293.66;
const SEMI = (n: number) => D4 * 2 ** (n / 12);
// Hijaz on D: D Eb F# G A Bb C D  (semitones 0 1 4 5 7 8 10 12)
const PHRASE = [0, 1, 4, 5, 7, 5, 4, 1, 0, -2, 0, 4, 5, 4, 1, 0];
const STEP_S = 0.6;

let timer: ReturnType<typeof setInterval> | null = null;
let master: GainNode | null = null;
let drone: OscillatorNode | null = null;
let step = 0;

export const isMusicPlaying = () => timer !== null;

function mark() {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.music = isMusicPlaying() ? 'on' : 'off';
  }
}

export function startMusic(): void {
  if (timer) return;
  const ac = audio();
  if (!ac) return;
  master = ac.createGain();
  master.gain.setValueAtTime(0.0001, ac.currentTime);
  master.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 1.5);
  master.connect(ac.destination);
  drone = ac.createOscillator();
  drone.type = 'sine';
  drone.frequency.value = D4 / 2;
  const droneGain = ac.createGain();
  droneGain.gain.value = 0.35;
  drone.connect(droneGain).connect(master);
  drone.start();
  const play = () => {
    if (!master) return;
    const n = PHRASE[step % PHRASE.length];
    step++;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.value = SEMI(n);
    const t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.6, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + STEP_S * 1.4);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + STEP_S * 1.5);
  };
  play();
  timer = setInterval(play, STEP_S * 1000);
  mark();
}

export function stopMusic(): void {
  if (timer) clearInterval(timer);
  timer = null;
  const ac = audio();
  if (ac && master) {
    const m = master;
    m.gain.cancelScheduledValues(ac.currentTime);
    m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), ac.currentTime);
    m.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.4);
    const d = drone;
    setTimeout(() => {
      d?.stop();
      m.disconnect();
    }, 500);
  }
  master = null;
  drone = null;
  mark();
}
