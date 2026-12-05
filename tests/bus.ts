import type { Seat } from '../src/game';
import type {
  ChannelHandlers,
  JoinResult,
  NetMessage,
  RoomBackend,
  RoomChannel,
  RoomState,
} from '../src/net/types';

/** In-memory room server shared by both devices; messages are delivered asynchronously. */
export class Bus {
  /** Number of upcoming guest->host intent messages to drop (simulates a flaky connection). */
  dropIntents = 0;
  room: { state: RoomState | null; version: number } = { state: null, version: 0 };
  /** Every message sent, in order (for checking what goes over the wire). */
  log: NetMessage[] = [];
  /** Every snapshot saved. */
  saved: RoomState[] = [];
  members = new Map<Seat, ChannelHandlers>();
  backend(): RoomBackend {
    return {
      createRoom: async () => true,
      joinRoom: async (): Promise<JoinResult> => ({ ok: true, seat: 1, ...this.room }),
      saveSnapshot: async (_c, state, version) => {
        this.saved.push(structuredClone(state));
        if (version > this.room.version) this.room = { state, version };
      },
      connect: async (_code, seat, h): Promise<RoomChannel> => {
        this.members.set(seat, h);
        this.presence();
        return {
          send: (m: NetMessage) => {
            this.log.push(structuredClone(m));
            const intent = m.t === 'intent' || m.t === 'handIntent' || m.t === 'uIntent';
            if (seat === 1 && intent && this.dropIntents > 0) {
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
