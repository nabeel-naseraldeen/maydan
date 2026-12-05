import type { GameState, Seat } from '../game';
import type { Intent } from '../session/host';
import type { HandIntent, HandView, RejectReason } from '../hand';
import type { UIntent, URejectReason, UView } from '../u';
import type { WordsIntent, WordsRejectReason, WordsView } from '../words';

/** What a room stores: a quiz state, or the guest's view of a card match. */
export type RoomState = GameState | HandView | UView | WordsView;

/** The card games this version knows; a quiz state has no `game` field. */
export const KNOWN_GAMES = ['hand', 'u', 'words'] as const;

export const isHandRoom = (s: RoomState | null): s is HandView =>
  !!s && (s as { game?: string }).game === 'hand';

export const isURoom = (s: RoomState | null): s is UView =>
  !!s && (s as { game?: string }).game === 'u';

export const isWordsRoom = (s: RoomState | null): s is WordsView =>
  !!s && (s as { game?: string }).game === 'words';

/** Which screen a room's stored state belongs to. */
export function roomGame(s: RoomState | null): 'hand' | 'u' | 'words' | 'quiz' | 'unknown' {
  if (isHandRoom(s)) return 'hand';
  if (isURoom(s)) return 'u';
  if (isWordsRoom(s)) return 'words';
  return isUnknownGameRoom(s) ? 'unknown' : 'quiz';
}

/** A room made by a newer version for a game this one does not know. */
export const isUnknownGameRoom = (s: RoomState | null): boolean => {
  const g = s ? (s as { game?: unknown }).game : undefined;
  return g !== undefined && !(KNOWN_GAMES as readonly unknown[]).includes(g);
};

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
  | { t: 'handHello'; name: string }
  /** U: the same five messages as Hand, for U rooms. */
  | { t: 'uView'; view: UView; version: number; sentAt: number }
  | { t: 'uIntent'; id: number; intent: UIntent }
  | { t: 'uReject'; id: number; reason: URejectReason }
  | { t: 'uLost' }
  | { t: 'uHello'; name: string }
  /** إنسان حيوان: the same five messages, for its rooms. */
  | { t: 'wView'; view: WordsView; version: number; sentAt: number }
  | { t: 'wIntent'; id: number; intent: WordsIntent }
  | { t: 'wReject'; id: number; reason: WordsRejectReason }
  | { t: 'wLost' }
  | { t: 'wHello'; name: string };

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
  /** إنسان حيوان: the host of `code` accepted an unknown word (one vote per host). */
  learnWord?(code: string, cat: string, word: string): Promise<void>;
  /** Words accepted by enough hosts to count for everyone. */
  learnedWords?(): Promise<{ cat: string; word: string }[]>;
  /** Friends, on backends that have them. */
  friends?: FriendsApi;
}

export type GameId = 'quiz' | 'hand' | 'u' | 'words';

export interface Friend {
  id: string;
  name: string;
  code: string;
  online: boolean;
  /** Our record against each other: wins and losses are mine. */
  wins: number;
  losses: number;
  draws: number;
}

export interface Invite {
  id: string;
  fromName: string;
  room: string;
  game: GameId;
}

export type AddFriendResult = 'ok' | 'already' | 'self' | 'not_found' | 'limit';

export interface FriendsApi {
  /** I am here (name, online dot); returns my friend code. */
  hello(name: string): Promise<string>;
  list(): Promise<Friend[]>;
  add(code: string): Promise<AddFriendResult>;
  /** Add the other player of a room I am seated in. */
  addFromRoom(room: string): Promise<AddFriendResult>;
  remove(id: string): Promise<void>;
  invite(id: string, room: string, game: GameId): Promise<boolean>;
  invites(): Promise<Invite[]>;
  dismiss(id: string): Promise<void>;
  /** The host records how a match ended: seat 0 or 1 won, or null for a draw. */
  recordMatch(room: string, game: GameId, winner: Seat | null): Promise<void>;
}
