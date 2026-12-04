import { setPackForTest } from '../src/session/voicePackStore';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame, type GameState, type Seat } from '../src/game';
import { buildBank } from '../src/content/bank';
import type { RawQuestion } from '../src/content/validate';
import { OnlineController, HOST_GRACE_MS, RESEND_MS } from '../src/session/online';
import type {
  ChannelHandlers,
  JoinResult,
  NetMessage,
  RoomBackend,
  RoomChannel,
} from '../src/net/types';

const cats = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id, icon: '' }));
const bank = buildBank(
  cats,
  cats.flatMap((c) =>
    ([200, 400, 600] as const).flatMap((points) =>
      [0, 1, 2].map((i): RawQuestion => ({
        id: `${c.id}-${points}-${i}`,
        category: c.id,
        points,
        question: 'q',
        options: ['ok', 'x', 'y', 'z'],
        answer: 0,
        source: 'https://example.org',
        verified: true,
      })),
    ),
  ),
);

/** In-memory room server shared by both devices; messages are delivered asynchronously. */
class Bus {
  /** Number of upcoming guest->host intent messages to drop (simulates a flaky connection). */
  dropIntents = 0;
  room: { state: GameState | null; version: number } = { state: null, version: 0 };
  members = new Map<Seat, ChannelHandlers>();
  backend(): RoomBackend {
    return {
      createRoom: async () => true,
      joinRoom: async (): Promise<JoinResult> => ({ ok: true, seat: 1, ...this.room }),
      saveSnapshot: async (_c, state, version) => {
        if (version > this.room.version) this.room = { state, version };
      },
      connect: async (_code, seat, h): Promise<RoomChannel> => {
        this.members.set(seat, h);
        this.presence();
        return {
          send: (m: NetMessage) => {
            if (seat === 1 && m.t === 'intent' && this.dropIntents > 0) {
              this.dropIntents--;
              return;
            }
            for (const [s, other] of this.members) {
              if (s !== seat) queueMicrotask(() => other.onMessage(structuredClone(m)));
            }
          },
          close: () => {
            this.members.delete(seat);
            this.presence();
          },
        };
      },
    };
  }
  presence() {
    const seats = [...this.members.keys()];
    for (const h of this.members.values()) h.onPresence(seats);
  }
}

const flush = () => vi.advanceTimersByTimeAsync(0);

describe('online rooms', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function pair() {
    const bus = new Bus();
    const host = new OnlineController(
      bus.backend(),
      'K7QX',
      0,
      createGame(
        bank.categories.map((c) => c.id),
        ['هدى', ''],
      ),
      1,
      { bank, name: 'هدى' },
    );
    await host.start();
    const guest = new OnlineController(bus.backend(), 'K7QX', 1, bus.room.state, bus.room.version, {
      bank,
      name: 'علي',
    });
    await guest.start();
    await flush();
    return { bus, host, guest };
  }

  it('guest joining is seen by the host and both share one state', async () => {
    const { host, guest } = await pair();
    expect(host.snap.state!.names).toEqual(['هدى', 'علي']);
    expect(guest.snap.state).toEqual(host.snap.state);
    expect(host.snap.opponentConnected).toBe(true);
    expect(guest.snap.opponentConnected).toBe(true);
  });

  it('plays picks and tiles through the host and keeps views identical', async () => {
    const { host, guest } = await pair();
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    for (let i = 0; i < 6; i++) {
      (i % 2 === 0 ? host : guest).send((i % 2) as Seat, {
        type: 'pickCategory',
        categoryId: ids[i],
      });
      await flush();
    }
    expect(host.snap.state!.phase).toBe('board');
    host.send(0, { type: 'openTile', col: 0, row: 0 });
    await flush();
    expect(guest.snap.state!.phase).toBe('question');
    expect(guest.snap.state!.active).toEqual(host.snap.state!.active);
    expect(guest.snap.version).toBe(host.snap.version);
  });

  it('applies only the action valid for the turn when both act at once', async () => {
    const { host, guest } = await pair();
    // both try to pick the same category at once; only seat 0 may pick first
    guest.send(1, { type: 'pickCategory', categoryId: 'a' });
    host.send(0, { type: 'pickCategory', categoryId: 'a' });
    await flush();
    expect(host.snap.state!.picks).toEqual(['a']);
    expect(guest.snap.state).toEqual(host.snap.state);
  });

  it('pauses the guest when the host is away, and resumes from the snapshot', async () => {
    const { bus, host, guest } = await pair();
    host.send(0, { type: 'pickCategory', categoryId: 'c' });
    await flush();
    host.close();
    await vi.advanceTimersByTimeAsync(HOST_GRACE_MS + 10);
    expect(guest.snap.paused).toBe(true);
    expect(guest.snap.opponentConnected).toBe(false);
    // host reopens the app: loads the snapshot and continues
    const back = new OnlineController(bus.backend(), 'K7QX', 0, bus.room.state, bus.room.version, {
      bank,
      name: 'هدى',
    });
    await back.start();
    await flush();
    expect(guest.snap.paused).toBe(false);
    expect(back.snap.state!.picks).toEqual(['c']);
    guest.send(1, { type: 'pickCategory', categoryId: 'd' });
    await flush();
    expect(back.snap.state!.picks).toEqual(['c', 'd']);
    expect(guest.snap.state).toEqual(back.snap.state);
  });

  it('a guest that closed the app rejoins with the current board and scores', async () => {
    const { bus, host, guest } = await pair();
    host.send(0, { type: 'pickCategory', categoryId: 'a' });
    await flush();
    guest.close();
    bus.presence();
    expect(host.snap.opponentConnected).toBe(false);
    const again = new OnlineController(bus.backend(), 'K7QX', 1, bus.room.state, bus.room.version, {
      bank,
      name: 'علي',
    });
    await again.start();
    await flush();
    expect(again.snap.state).toEqual(host.snap.state);
    expect(host.snap.opponentConnected).toBe(true);
  });

  it('re-sends a guest move that was lost, and applies it once', async () => {
    const { bus, host, guest } = await pair();
    host.send(0, { type: 'pickCategory', categoryId: 'a' });
    await flush();
    bus.dropIntents = 2;
    guest.send(1, { type: 'pickCategory', categoryId: 'b' });
    await flush();
    expect(host.snap.state!.picks).toEqual(['a']);
    await vi.advanceTimersByTimeAsync(RESEND_MS * 3 + 10);
    expect(host.snap.state!.picks).toEqual(['a', 'b']);
    expect(guest.snap.state).toEqual(host.snap.state);
    // no further re-sends once acknowledged
    const v = host.snap.version;
    await vi.advanceTimersByTimeAsync(RESEND_MS * 6);
    expect(host.snap.version).toBe(v);
  });

  it('a duplicate move has no extra effect', async () => {
    const { host, guest } = await pair();
    host.send(0, { type: 'pickCategory', categoryId: 'a' });
    await flush();
    guest.send(1, { type: 'pickCategory', categoryId: 'b' });
    guest.send(1, { type: 'pickCategory', categoryId: 'b' });
    await flush();
    expect(host.snap.state!.picks).toEqual(['a', 'b']);
  });

  it('a guest resuming from the background re-syncs to the host state', async () => {
    const { bus, host, guest } = await pair();
    // host moves on while the guest misses the broadcast
    const members = bus.members.get(1)!;
    bus.members.delete(1);
    host.send(0, { type: 'pickCategory', categoryId: 'a' });
    await flush();
    bus.members.set(1, members);
    expect(guest.snap.state!.picks).toEqual([]);
    guest.resync();
    await flush();
    expect(guest.snap.state).toEqual(host.snap.state);
  });

  it('delivers quick reactions to both players, at most one per second', async () => {
    const { host, guest } = await pair();
    const seenByHost: string[] = [];
    const seenByGuest: string[] = [];
    host.subscribeReactions((r) => seenByHost.push(`${r.seat}${r.emoji}`));
    guest.subscribeReactions((r) => seenByGuest.push(`${r.seat}${r.emoji}`));
    expect(guest.react('😂')).toBe(true);
    expect(guest.react('🔥')).toBe(false); // too soon
    await flush();
    expect(seenByGuest).toEqual(['1😂']);
    expect(seenByHost).toEqual(['1😂']);
    await vi.advanceTimersByTimeAsync(1001);
    expect(guest.react('🔥')).toBe(true);
    expect(guest.react('🍕')).toBe(false); // not one of the six
  });

  it('delivers voice lines, spaced further apart, and rejects unknown ones', async () => {
    const { host, guest } = await pair();
    const seenByHost: string[] = [];
    host.subscribeReactions((r) => seenByHost.push(`${r.seat}${r.emoji}`));
    expect(guest.react('v:yalla')).toBe(true);
    await vi.advanceTimersByTimeAsync(1001);
    expect(guest.react('v:bye')).toBe(false); // voice lines wait 2.5 s
    await vi.advanceTimersByTimeAsync(1500);
    expect(guest.react('v:bye')).toBe(true);
    expect(guest.react('v:nope')).toBe(false);
    await flush();
    expect(seenByHost).toEqual(['1v:yalla', '1v:bye']);
  });

  it('sends pack clips with their emoji and label, only from this device pack', async () => {
    const { host, guest } = await pair();
    const seen: string[] = [];
    host.subscribeReactions((r) => seen.push(`${r.emoji} ${r.icon} ${r.label}`));
    expect(guest.react('p:mine/hi')).toBe(false); // no pack on this device
    setPackForTest({
      id: 'mine',
      name: 'حزمتي',
      clips: [{ id: 'hi', emoji: '👋', label: 'أهلين', file: 'hi.mp3' }],
      audio: { hi: new Uint8Array([1]) },
    });
    expect(guest.react('p:mine/other')).toBe(false);
    expect(guest.react('p:mine/hi')).toBe(true);
    await flush();
    expect(seen).toEqual(['p:mine/hi 👋 أهلين']);
    setPackForTest(null);
  });
});
