import type { GameState, Seat } from '../game';
import type {
  AddFriendResult,
  ChannelHandlers,
  Friend,
  FriendsApi,
  GameId,
  Invite,
  JoinResult,
  NetMessage,
  RoomBackend,
  RoomChannel,
} from './types';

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

/** Friends, kept in localStorage with the same rules as the server functions. */
interface LocalFriends {
  profiles: Record<string, { code: string; name: string; seen: number }>;
  pairs: [string, string][];
  invites: {
    id: string;
    from: string;
    to: string;
    room: string;
    game: GameId;
    at: number;
    gone?: boolean;
  }[];
  results: { room: string; host: string; guest: string; winner: Seat | null; at: number }[];
}
const FRIENDS = 'maydan.localFriends';
const loadF = (): LocalFriends => ({
  profiles: {},
  pairs: [],
  invites: [],
  results: [],
  ...JSON.parse(localStorage.getItem(FRIENDS) ?? '{}'),
});
const saveF = (f: LocalFriends) => localStorage.setItem(FRIENDS, JSON.stringify(f));
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function localFriends(me: string): FriendsApi {
  const ensure = (f: LocalFriends) => {
    if (!f.profiles[me]) {
      let code = '';
      for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      f.profiles[me] = { code, name: '', seen: Date.now() };
    }
    return f.profiles[me];
  };
  const isFriend = (f: LocalFriends, other: string) =>
    f.pairs.some(([a, b]) => a === me && b === other);
  const befriend = (f: LocalFriends, other: string): AddFriendResult => {
    if (other === me) return 'self';
    if (isFriend(f, other)) return 'already';
    f.pairs.push([me, other], [other, me]);
    saveF(f);
    return 'ok';
  };
  return {
    async hello(name) {
      const f = loadF();
      const p = ensure(f);
      Object.assign(p, { name: name.slice(0, 20), seen: Date.now() });
      saveF(f);
      return p.code;
    },
    async list() {
      const f = loadF();
      return f.pairs
        .filter(([a]) => a === me)
        .map(([, id]): Friend => {
          const p = f.profiles[id];
          const games = f.results.filter(
            (r) => (r.host === me && r.guest === id) || (r.host === id && r.guest === me),
          );
          const mine = (r: (typeof games)[number]) => (r.host === me ? 0 : 1);
          return {
            id,
            name: p?.name ?? '',
            code: p?.code ?? '',
            online: (p?.seen ?? 0) > Date.now() - 75_000,
            wins: games.filter((r) => r.winner !== null && r.winner === mine(r)).length,
            losses: games.filter((r) => r.winner !== null && r.winner !== mine(r)).length,
            draws: games.filter((r) => r.winner === null).length,
          };
        })
        .sort((a, b) => Number(b.online) - Number(a.online));
    },
    async add(code) {
      const f = loadF();
      ensure(f);
      const other = Object.entries(f.profiles).find(
        ([, p]) => p.code === code.trim().toUpperCase(),
      );
      return other ? befriend(f, other[0]) : 'not_found';
    },
    async addFromRoom(room) {
      const f = loadF();
      ensure(f);
      const r = rooms()[room.toUpperCase()];
      const other = r && (r.host === me ? r.guest : r.guest === me ? r.host : null);
      return other && f.profiles[other] ? befriend(f, other) : 'not_found';
    },
    async remove(id) {
      const f = loadF();
      f.pairs = f.pairs.filter(([a, b]) => !((a === me && b === id) || (a === id && b === me)));
      saveF(f);
    },
    async invite(id, room, game) {
      const f = loadF();
      const r = rooms()[room];
      if (!isFriend(f, id) || !r || r.host !== me || r.guest) return false;
      f.invites = f.invites.filter((i) => !(i.from === me && i.to === id));
      f.invites.push({
        id: String(Math.random()).slice(2),
        from: me,
        to: id,
        room,
        game,
        at: Date.now(),
      });
      saveF(f);
      return true;
    },
    async invites() {
      const f = loadF();
      const all = rooms();
      return f.invites
        .filter(
          (i) =>
            i.to === me &&
            !i.gone &&
            i.at > Date.now() - 10 * 60_000 &&
            all[i.room]?.host === i.from &&
            !all[i.room]?.guest,
        )
        .map((i): Invite => ({
          id: i.id,
          fromName: f.profiles[i.from]?.name ?? '',
          room: i.room,
          game: i.game,
        }));
    },
    async dismiss(id) {
      const f = loadF();
      f.invites.forEach((i) => i.id === id && i.to === me && (i.gone = true));
      saveF(f);
    },
    async recordMatch(room, _game, winner) {
      const f = loadF();
      const r = rooms()[room];
      if (!r || r.host !== me || !r.guest) return;
      if (f.results.some((x) => x.room === room && x.at > Date.now() - 60_000)) return;
      f.results.push({ room, host: me, guest: r.guest, winner, at: Date.now() });
      saveF(f);
    },
  };
}

export class LocalBackend implements RoomBackend {
  readonly friends: FriendsApi;
  constructor(private readonly user: string) {
    this.friends = localFriends(user);
  }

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
