import { useEffect, useMemo, useState } from 'preact/hooks';
import { createGame, type GameConfig, type GameState } from '../game';
import { categoriesFor } from '../content/bank';
import type { Bank } from '../content/bank';
import { recentlySeen } from '../content/seen';
import { HostEngine } from './host';
import type { GameView } from '../ui/view';

/** "Pass the phone" match: both seats on this device, host engine runs locally. */
export function useLocalGame(bank: Bank, names: [string, string], config: GameConfig): GameView {
  const host = useMemo(
    () =>
      new HostEngine(
        createGame(
          categoriesFor(bank, config.tiers).map((c) => c.id),
          names,
          config,
        ),
        {
          bank,
          seen: () => new Set(recentlySeen()),
        },
      ),
    [bank, names[0], names[1], config.perPlayer, config.tiers],
  );
  const [state, setState] = useState<GameState>(host.state);
  useEffect(() => {
    setState(host.state);
    const off = host.subscribe(setState);
    return () => {
      off();
      host.dispose();
    };
  }, [host]);
  return {
    state,
    mySeats: [0, 1],
    send: (seat, intent) => host.intent(seat, intent),
    hostNow: Date.now,
    mode: 'local',
  };
}
