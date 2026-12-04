import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import type { Category, GameState, Seat } from '../game';
import type { Intent } from '../session/host';
import { formatNumber, localizeDigits } from './digits';
import type { DigitStyle } from './settings';

/** Everything a game screen needs, whether the match is local or online. */
export interface GameView {
  state: GameState;
  /** Seats this device may act for: both in local play, one online. */
  mySeats: Seat[];
  send: (seat: Seat, intent: Intent) => void;
  /** Current time on the host's clock. */
  hostNow: () => number;
  mode: 'local' | 'online';
  online?: { code: string; opponentConnected: boolean; paused: boolean };
  /** Online only: result-screen extras from local progress. */
  progress?: { h2h: import('./progress').Record3 | null; earned: import('./progress').Badge[] };
  /** Online only: send a quick reaction, and the reaction currently shown per seat. */
  reactions?: {
    send: (emoji: string) => void;
    shown: [ShownReaction | null, ShownReaction | null];
  };
}

/** A reaction bubble; icon and label are set for voice pack clips. */
export interface ShownReaction {
  emoji: string;
  id: number;
  icon?: string;
  label?: string;
}

export const DigitsContext = createContext<DigitStyle>('arabic');
export const CategoriesContext = createContext<Category[]>([]);
export const SoundContext = createContext<boolean>(true);
export const HapticsContext = createContext<boolean>(true);

export function useDigits() {
  const style = useContext(DigitsContext);
  return {
    num: (n: number) => formatNumber(n, style),
    text: (s: string) => localizeDigits(s, style),
  };
}

export function useCategory() {
  const cats = useContext(CategoriesContext);
  return (id: string) => cats.find((c) => c.id === id) ?? { id, name: id, icon: '' };
}

/** Re-render periodically while `active` (for countdowns). */
export function useTicker(active: boolean, ms = 250): void {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [active, ms]);
}

export function seatName(state: GameState, seat: Seat): string {
  return state.names[seat] || (seat === 0 ? 'اللاعب الأول' : 'اللاعب الثاني');
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Animate a number from its previous value to `value` (instant under reduced motion). */
export function useCountUp(value: number, ms = 800): number {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (reducedMotion() || shown === value) {
      setShown(value);
      return;
    }
    const from = shown;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - p) ** 3;
      setShown(Math.round(from + (value - from) * eased));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // only restart when the target changes
  }, [value]);
  return shown;
}
