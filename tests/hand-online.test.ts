import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HandOnlineController, loadFullState } from '../src/session/handOnline';
import { HAND_RULES, newLobby, viewFor, type HandView } from '../src/hand';
import { seededRandom } from '../src/content/rng';
import { Bus } from './bus';

const flush = () => vi.advanceTimersByTimeAsync(0);
const store = new Map<string, string>();

describe('online Saudi Hand', () => {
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

  async function pair() {
    const bus = new Bus();
    const lobby = viewFor(newLobby(['هدى', '']), 1);
    bus.room = { state: lobby, version: 1 };
    const host = new HandOnlineController(bus.backend(), 'H4ND', 0, lobby, 1, {
      name: 'هدى',
      host: { random: seededRandom(7) },
    });
    await host.start();
    await flush();
    const guest = new HandOnlineController(
      bus.backend(),
      'H4ND',
      1,
      bus.room.state as HandView,
      bus.room.version,
      { name: 'علي' },
    );
    await guest.start();
    await flush();
    await flush();
    return { bus, host, guest };
  }

  it('starts when the guest joins and keeps each hand on its own device', async () => {
    const { bus, host, guest } = await pair();
    const hv = host.snap.view!;
    const gv = guest.snap.view!;
    expect(hv.phase).toBe('playing');
    expect(gv.names).toEqual(['هدى', 'علي']);
    expect(hv.hand.length + gv.hand.length).toBe(29);
    expect(gv.opponentCount).toBe(hv.hand.length);
    // nothing the guest can read holds the host's cards or the stock
    const stored = JSON.stringify(bus.room.state);
    expect(stored).not.toContain('"stock"');
    expect((bus.room.state as HandView).hand).toEqual(gv.hand);
    expect(hv.hand.some((c) => gv.hand.includes(c))).toBe(false);
  });

  it('plays turns across devices, rejects bad moves with a reason, and survives a dropped move', async () => {
    const { bus, host, guest } = await pair();
    const starter = host.snap.view!.turn;
    const first = starter === 0 ? host : guest;
    const second = starter === 0 ? guest : host;
    // the starter has 15 cards and no draw on the first turn
    first.send({ type: 'draw', from: 'stock' });
    await flush();
    expect(first.snap.reject?.reason).toBe('already_drew');
    const card = first.snap.view!.hand[0];
    bus.dropIntents = first === guest ? 1 : 0;
    first.send({ type: 'endTurn', melds: [], layoffs: [], swaps: [], discard: card });
    await flush();
    await vi.advanceTimersByTimeAsync(1600); // resend after a drop
    await flush();
    expect(host.snap.view!.turn).toBe(second.snap.seat);
    expect(guest.snap.view!.discardTop).toBe(card);
    second.send({ type: 'draw', from: 'stock' });
    await flush();
    await flush();
    expect(second.snap.view!.hand).toHaveLength(15);
  });

  it('plays a timed-out turn for the player', async () => {
    const { host, guest } = await pair();
    const starter = host.snap.view!.turn;
    await vi.advanceTimersByTimeAsync(HAND_RULES.turnMs + 10);
    await flush();
    expect(guest.snap.view!.turn).not.toBe(starter);
    expect(guest.snap.view!.discardCount).toBe(1);
  });

  it('resumes the guest after a reconnect with the same hand', async () => {
    const { bus, guest } = await pair();
    const hand = guest.snap.view!.hand;
    guest.close();
    await flush();
    const again = new HandOnlineController(
      bus.backend(),
      'H4ND',
      1,
      bus.room.state as HandView,
      bus.room.version,
      { name: 'علي' },
    );
    await again.start();
    await flush();
    await flush();
    expect(again.snap.view!.hand).toEqual(hand);
  });

  it('resumes the host from its device, or tells both players the match is lost', async () => {
    const { bus, host, guest } = await pair();
    const hand = host.snap.view!.hand;
    expect(loadFullState('H4ND')?.state.hands[0]).toEqual(hand);
    host.close();
    await flush();
    const back = new HandOnlineController(bus.backend(), 'H4ND', 0, bus.room.state as HandView, 9, {
      name: 'هدى',
    });
    expect(back.snap.view!.hand).toEqual(hand);
    back.close();
    store.clear(); // a new phone
    const lost = new HandOnlineController(bus.backend(), 'H4ND', 0, bus.room.state as HandView, 9, {
      name: 'هدى',
      host: { random: seededRandom(3) },
    });
    await lost.start();
    await flush();
    await flush();
    expect(lost.snap.lost).toBe(true);
    expect(guest.snap.lost).toBe(true);
    lost.newMatch();
    await flush();
    await flush();
    expect(guest.snap.lost).toBe(false);
    expect(guest.snap.view!.phase).toBe('playing');
    expect(guest.snap.view!.round).toBe(1);
  });

  it('carries reactions in a Hand match', async () => {
    const { host, guest } = await pair();
    const seen: string[] = [];
    host.subscribeReactions((r) => seen.push(`${r.seat}${r.emoji}`));
    expect(guest.react('v:yalla')).toBe(true);
    await flush();
    expect(seen).toEqual(['1v:yalla']);
  });

  it('keeps Hand’s original message names on the wire', async () => {
    const { bus, guest } = await pair();
    const card = guest.snap.view!.hand[0];
    guest.send({ type: 'endTurn', melds: [], layoffs: [], swaps: [], discard: card });
    await flush();
    const names = new Set(bus.log.map((m) => m.t));
    expect(names.has('handHello')).toBe(true);
    expect(names.has('handView')).toBe(true);
    expect(names.has('handIntent') || names.has('handReject')).toBe(true);
    expect([...names].some((n) => n.startsWith('u'))).toBe(false);
  });
});
