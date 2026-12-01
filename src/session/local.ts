import { useEffect, useMemo, useState } from 'preact/hooks';
import { createGame, type GameState } from '../game';
import type { Bank } from '../content/bank';
import { recentlySeen } from '../content/seen';
import { HostEngine } from './host';
import type { GameView } from '../ui/view';

/** "Pass the phone" match: both seats on this device, host engine runs locally. */
export function useLocalGame(bank: Bank, names: [string, string]): GameView {
  const host = useMemo(
    () =>
      new HostEngine(
        createGame(
          bank.categories.map((c) => c.id),
          names,
        ),
        {
          bank,
          seen: () => new Set(recentlySeen()),
        },
      ),
    [bank, names[0], names[1]],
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
