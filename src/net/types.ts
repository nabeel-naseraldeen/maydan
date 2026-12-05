import type { GameState, Seat } from '../game';
import type { Intent } from '../session/host';
import type { HandIntent, HandView, RejectReason } from '../hand';

/** What a room stores: a quiz state, or the guest's view of a Hand match. */
export type RoomState = GameState | HandView;

export const isHandRoom = (s: RoomState | null): s is HandView =>
  !!s && (s as { game?: string }).game === 'hand';

export type JoinResult =
  | { ok: true; seat: Seat; state: RoomState | null; version: number }
  | { ok: false; error: 'not_found' | 'full' | 'expired' };

/** Messages sent over the room's realtime channel. */
export type NetMessage =
  | { t: 'state'; state: GameState; version: number; sentAt: number }
  | { t: 'intent'; intent: Intent }
  | { t: 'hello'; name: string; seen: string[] }
  | { t: 'ping'; at: number }
  | { t: 'pong'; at: number; hostAt: number }
  | { t: 'react'; seat: Seat; emoji: string; icon?: string; label?: string }
  /** Saudi Hand: the guest's view (host → guest). */
  | { t: 'handView'; view: HandView; version: number; sentAt: number }
  /** Saudi Hand: a guest move, resent until a newer view or a rejection arrives. */
  | { t: 'handIntent'; id: number; intent: HandIntent }
  | { t: 'handReject'; id: number; reason: RejectReason }
  /** Saudi Hand: the host no longer has the match. */
  | { t: 'handLost' }
  | { t: 'handHello'; name: string };

export interface RoomChannel {
  send(msg: NetMessage): void;
  close(): void;
}

export interface ChannelHandlers {
  onMessage(msg: NetMessage): void;
  /** Seats currently connected to the channel (including our own). */
  onPresence(seats: Seat[]): void;
  /** Called when the channel re-joins after a dropped connection. */
  onReady?(): void;
}

/** Where rooms live. Supabase in production; a same-browser fake for local testing. */
export interface RoomBackend {
  /** Create a room seated with this device as host; false if the code is taken. */
  createRoom(code: string, state: RoomState): Promise<boolean>;
  /** Join (or re-join) a room by code. */
  joinRoom(code: string): Promise<JoinResult>;
  /** Persist the host's latest state (host only). */
  saveSnapshot(code: string, state: RoomState, version: number): Promise<void>;
  connect(code: string, seat: Seat, handlers: ChannelHandlers): Promise<RoomChannel>;
}
