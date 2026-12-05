import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadTableState, TableOnlineController } from '../src/session/cardRoom';
import { U_GAME } from '../src/session/games';
import {
  botUStep,
  newULobby,
  U_RULES,
  uViewFor,
  type UIntent,
  type URejectReason,
  type UState,
  type UView,
} from '../src/u';
import { seededRandom } from '../src/content/rng';
import type { Seat } from '../src/game';
import { Bus } from './bus';

const flush = () => vi.advanceTimersByTimeAsync(0);
const store = new Map<string, string>();
const CODE = 'UROOM1';
const full = () => loadTableState<UState>(U_GAME.store, 'u', CODE)!.state;
type Ctrl = TableOnlineController<UState, UView, UIntent, URejectReason>;

describe('online U rooms', () => {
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

  const guestOf = (bus: Bus) =>
    new TableOnlineController(
      U_GAME,
      bus.backend(),
      CODE,
      1,
      bus.room.state as UView,
      bus.room.version,
      {
        name: 'علي',
      },
    );

  async function pair(seed = 7) {
    const bus = new Bus();
    const lobby = uViewFor(newULobby(['هدى', '']), 1);
    bus.room = { state: lobby, version: 1 };
    const host = new TableOnlineController(U_GAME, bus.backend(), CODE, 0, lobby, 1, {
      name: 'هدى',
      host: { random: seededRandom(seed) },
    });
    await host.start();
    await flush();
    const guest = guestOf(bus);
    await guest.start();
    await flush();
    await flush();
    return { bus, host, guest };
  }

  /** One move by whoever must move, chosen by the bot rules from the host's full state. */
  async function step(host: Ctrl, guest: Ctrl, random: () => number) {
    const s = full();
    if (s.phase === 'roundEnd') {
      await vi.advanceTimersByTimeAsync(U_RULES.roundEndMs + 10);
      return;
    }
    const seat: Seat = s.turn;
    (seat === 0 ? host : guest).send(botUStep(s, seat, random));
    await flush();
    await flush();
  }

  it('plays a whole U match to 500 between two devices', async () => {
    const { host, guest } = await pair();
    const random = seededRandom(11);
    let rejects = 0;
    host.subscribe((s) => s.reject && rejects++);
    guest.subscribe((s) => s.reject && rejects++);
    for (let i = 0; i < 3000 && full().phase !== 'ended'; i++) await step(host, guest, random);
    expect(full().phase).toBe('ended');
    expect(rejects).toBe(0);
    expect(Math.max(...guest.snap.view!.totals)).toBeGreaterThanOrEqual(U_RULES.target);
    expect(guest.snap.view!.totals).toEqual(full().totals);
  });

  it('resends a dropped move and the host applies it once', async () => {
    const { bus, host, guest } = await pair(3);
    // let the host move until it is the guest's turn
    const random = seededRandom(5);
    for (let i = 0; i < 50 && full().turn !== 1; i++) await step(host, guest, random);
    expect(full().turn).toBe(1);
    const before = full().seq;
    bus.dropIntents = 1;
    guest.send(botUStep(full(), 1, random));
    await flush();
    expect(full().seq).toBe(before);
    await vi.advanceTimersByTimeAsync(1600);
    await flush();
    expect(full().seq).toBe(before + 1);
    expect(guest.snap.view!.seq).toBe(before + 1);
  });

  it('resumes the guest after a reconnect with the same hand', async () => {
    const { bus, guest } = await pair();
    const hand = guest.snap.view!.hand;
    guest.close();
    await flush();
    const again = guestOf(bus);
    await again.start();
    await flush();
    await flush();
    expect(again.snap.view!.hand).toEqual(hand);
    expect(bus.log.some((m) => m.t === 'uHello')).toBe(true);
  });

  it('tells both players with uLost when the host no longer has the match', async () => {
    const { bus, host, guest } = await pair();
    host.close();
    store.clear(); // a new phone
    const lost = new TableOnlineController(
      U_GAME,
      bus.backend(),
      CODE,
      0,
      bus.room.state as UView,
      9,
      {
        name: 'هدى',
        host: { random: seededRandom(3) },
      },
    );
    await lost.start();
    await flush();
    await flush();
    expect(lost.snap.lost).toBe(true);
    expect(guest.snap.lost).toBe(true);
    expect(bus.log.some((m) => m.t === 'uLost')).toBe(true);
    lost.newMatch();
    await flush();
    await flush();
    expect(guest.snap.lost).toBe(false);
    expect(guest.snap.view!.phase).toBe('playing');
  });

  it('never sends or stores the host’s cards or the stock order', async () => {
    const { bus, host, guest } = await pair(9);
    const random = seededRandom(2);
    for (let i = 0; i < 400 && full().phase === 'playing'; i++) {
      await step(host, guest, random);
      const s = full();
      if (s.phase !== 'playing') break;
      const last = [...bus.log].reverse().find((m) => m.t === ('uView' as string)) as unknown as {
        view: UView;
      };
      expect(last.view.seat).toBe(1);
      expect(last.view.hand).toEqual(s.hands[1]);
      expect(last.view.hand.some((c) => s.hands[0].includes(c))).toBe(false);
    }
    // during play (before any round result reveals the hands), nothing holds the full state
    const views = [
      ...bus.log
        .filter((m) => m.t === ('uView' as string))
        .map((m) => (m as unknown as { view: UView }).view),
      ...(bus.saved as UView[]),
    ].filter((v) => v.results.length === 0);
    expect(views.length).toBeGreaterThan(10);
    for (const v of views) {
      const json = JSON.stringify(v);
      expect(json).not.toContain('"stock"');
      expect(json).not.toContain('"hands"');
      expect(json).not.toContain('"discard"');
      expect(v.seat).toBe(1);
    }
    expect(bus.log.map((m) => m.t).some((t) => t.startsWith('hand'))).toBe(false);
  });
});
