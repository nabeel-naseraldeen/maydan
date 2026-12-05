import type { GameState, Seat } from '../game';
import type { ChannelHandlers, JoinResult, NetMessage, RoomBackend, RoomChannel } from './types';

/**
 * Same-browser stand-in for Supabase, for development and automated tests only:
 * rooms live in localStorage, messages travel over BroadcastChannel between tabs.
 * Enable with `?backend=local&user=<id>` (each tab passes its own user id).
 */
interface LocalRoom {
  code: string;
  host: string;
  guest: string | null;
  state: GameState | null;
  version: number;
  expiresAt: number;
}

const KEY = 'maydan.localRooms';
const DAY = 24 * 60 * 60 * 1000;

const rooms = (): Record<string, LocalRoom> => JSON.parse(localStorage.getItem(KEY) ?? '{}');
const saveRooms = (r: Record<string, LocalRoom>) => localStorage.setItem(KEY, JSON.stringify(r));

const VOTES = 'maydan.localWordVotes';

export class LocalBackend implements RoomBackend {
  constructor(private readonly user: string) {}

  /** Same rule as the server: three different hosts make a word count. */
  async learnWord(code: string, cat: string, word: string): Promise<void> {
    const r = rooms()[code];
    if (!r || r.host !== this.user || !r.guest) return;
    const votes: Record<string, string[]> = JSON.parse(localStorage.getItem(VOTES) ?? '{}');
    const k = `${cat}|${word}`;
    votes[k] = [...new Set([...(votes[k] ?? []), this.user])];
    localStorage.setItem(VOTES, JSON.stringify(votes));
  }

  async learnedWords(): Promise<{ cat: string; word: string }[]> {
    const votes: Record<string, string[]> = JSON.parse(localStorage.getItem(VOTES) ?? '{}');
    return Object.entries(votes)
      .filter(([, v]) => v.length >= 3)
      .map(([k]) => ({ cat: k.split('|')[0], word: k.split('|')[1] }));
  }

  async createRoom(code: string, state: GameState): Promise<boolean> {
    const all = rooms();
    if (all[code] && all[code].expiresAt > Date.now()) return false;
    all[code] = {
      code,
      host: this.user,
      guest: null,
      state,
      version: 1,
      expiresAt: Date.now() + DAY,
    };
    saveRooms(all);
    return true;
  }

  async joinRoom(code: string): Promise<JoinResult> {
    const all = rooms();
    const r = all[code];
    if (!r) return { ok: false, error: 'not_found' };
    if (r.expiresAt < Date.now()) return { ok: false, error: 'expired' };
    if (r.host === this.user) return { ok: true, seat: 0, state: r.state, version: r.version };
    if (r.guest && r.guest !== this.user) return { ok: false, error: 'full' };
    r.guest = this.user;
    saveRooms(all);
    return { ok: true, seat: 1, state: r.state, version: r.version };
  }

  async saveSnapshot(code: string, state: GameState, version: number): Promise<void> {
    const all = rooms();
    const r = all[code];
    if (!r || r.host !== this.user || r.version >= version) return;
    Object.assign(r, { state, version, expiresAt: Date.now() + DAY });
    saveRooms(all);
  }

  async connect(code: string, seat: Seat, h: ChannelHandlers): Promise<RoomChannel> {
    const bc = new BroadcastChannel(`maydan-room-${code}`);
    const lastSeen: Record<number, number> = { [seat]: Infinity };
    const report = () =>
      h.onPresence(([0, 1] as Seat[]).filter((s) => (lastSeen[s] ?? 0) > Date.now() - 2500));
    bc.onmessage = (
      e: MessageEvent<{ kind: 'beat'; seat: Seat } | { kind: 'msg'; msg: NetMessage }>,
    ) => {
      if (e.data.kind === 'beat') {
        const was = (lastSeen[e.data.seat] ?? 0) > Date.now() - 2500;
        lastSeen[e.data.seat] = Date.now();
        if (!was) report();
      } else h.onMessage(e.data.msg);
    };
    const beat = () => bc.postMessage({ kind: 'beat', seat });
    beat();
    const timer = setInterval(() => {
      beat();
      report();
    }, 1000);
    report();
    return {
      send: (msg) => bc.postMessage({ kind: 'msg', msg }),
      close: () => {
        clearInterval(timer);
        bc.close();
      },
    };
  }
}
