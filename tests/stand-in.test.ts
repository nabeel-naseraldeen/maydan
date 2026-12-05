import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadTableState, STAND_IN_MS, TableOnlineController } from '../src/session/cardRoom';
import { U_GAME } from '../src/session/games';
import { newULobby, uViewFor, type UState, type UView } from '../src/u';
import { seededRandom } from '../src/content/rng';
import { Bus } from './bus';

const flush = () => vi.advanceTimersByTimeAsync(0);
const store = new Map<string, string>();
const CODE = 'STAND1';
const full = () => loadTableState<UState>(U_GAME.store, 'u', CODE)!.state;

describe('the computer stands in for a guest who left', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function pair(rounds = 0) {
    const bus = new Bus();
    const lobby = uViewFor(newULobby(['هدى', ''], rounds), 1);
    bus.room = { state: lobby, version: 1 };
    const host = new TableOnlineController(U_GAME, bus.backend(), CODE, 0, lobby, 1, {
      name: 'هدى',
      host: { random: seededRandom(5) },
    });
    await host.start();
    await flush();
    const join = async () => {
      const g = new TableOnlineController(
        U_GAME,
        bus.backend(),
        CODE,
        1,
        bus.room.state as UView,
        bus.room.version,
        { name: 'علي' },
      );
      await g.start();
      await flush();
      await flush();
      return g;
    };
    return { bus, host, guest: await join(), join };
  }

  /** Let the guest's seat come up: the host draws and passes when it is the host's turn. */
  async function toGuestTurn(host: TableOnlineController<UState, UView, never, never>) {
    for (let i = 0; i < 20 && full().turn !== 1; i++) {
      const s = full();
      if (s.needColour) host.send({ type: 'colour', colour: 0 } as never);
      else if (!s.hasDrawn) host.send({ type: 'draw' } as never);
      else host.send({ type: 'pass' } as never);
      await flush();
    }
  }

  it('plays the guest’s turns after they have been gone a while, and stops when they return', async () => {
    const { host, guest, join } = await pair();
    const h = host as unknown as TableOnlineController<UState, UView, never, never>;
    await toGuestTurn(h);
    expect(full().turn).toBe(1);
    guest.close();
    await flush();
    const seq = full().seq;
    // a short drop is not enough
    await vi.advanceTimersByTimeAsync(STAND_IN_MS - 1000);
    expect(full().seq).toBe(seq);
    expect(host.snap.standIn).toBeFalsy();
    await vi.advanceTimersByTimeAsync(1000 + 2500);
    expect(host.snap.standIn).toBe(true);
    expect(full().seq).toBeGreaterThan(seq);
    // the guest comes back: the computer stops and it waits for them again
    await join();
    expect(host.snap.standIn).toBe(false);
    await toGuestTurn(h);
    const waiting = full().seq;
    await vi.advanceTimersByTimeAsync(5000);
    expect(full().seq).toBe(waiting);
  });

  it('carries the chosen number of rounds from the room to the host', async () => {
    const { host } = await pair(3);
    expect(full().rounds).toBe(3);
    expect(host.snap.view!.rounds).toBe(3);
  });
});
