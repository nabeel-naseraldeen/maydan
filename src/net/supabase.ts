import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { GameState, Seat } from '../game';
import type {
  AddFriendResult,
  ChannelHandlers,
  Friend,
  FriendsApi,
  Invite,
  JoinResult,
  NetMessage,
  RoomBackend,
  RoomChannel,
} from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = (): boolean => !!url && !!key;

let client: SupabaseClient | null = null;

async function signedIn(): Promise<SupabaseClient> {
  if (!client) client = createClient(url!, key!, { auth: { persistSession: true } });
  const { data } = await client.auth.getSession();
  if (!data.session) {
    // Anonymous sign-in gives this device a stable user id (kept in local storage).
    const { error } = await client.auth.signInAnonymously();
    if (error) throw error;
  }
  const { data: s } = await client.auth.getSession();
  await client.realtime.setAuth(s.session?.access_token ?? null);
  return client;
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const sb = await signedIn();
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

const supabaseFriends: FriendsApi = {
  hello: (name) => rpc<string>('friends_hello', { p_name: name }),
  list: async () => (await rpc<Friend[] | null>('friends_list')) ?? [],
  add: (code) => rpc<AddFriendResult>('add_friend', { p_code: code }),
  addFromRoom: (room) => rpc<AddFriendResult>('add_room_friend', { p_room: room }),
  remove: (id) => rpc<void>('remove_friend', { p_id: id }),
  invite: (id, room, game) => rpc<boolean>('send_invite', { p_to: id, p_room: room, p_game: game }),
  invites: async () =>
    (
      (await rpc<{ id: string; from_name: string; room: string; game: Invite['game'] }[] | null>(
        'my_invites',
      )) ?? []
    ).map((i) => ({ id: i.id, fromName: i.from_name, room: i.room, game: i.game })),
  dismiss: (id) => rpc<void>('dismiss_invite', { p_id: id }),
  recordMatch: async (room, game, winner) =>
    void (await rpc<boolean>('record_match', { p_room: room, p_game: game, p_winner: winner })),
};

export class SupabaseBackend implements RoomBackend {
  readonly friends = supabaseFriends;

  async createRoom(code: string, state: GameState): Promise<boolean> {
    const sb = await signedIn();
    const { data, error } = await sb.rpc('create_room', { p_code: code, p_state: state });
    if (error) throw error;
    return data === true;
  }

  async joinRoom(code: string): Promise<JoinResult> {
    const sb = await signedIn();
    const { data, error } = await sb.rpc('join_room', { p_code: code });
    if (error) throw error;
    const res = data as { status: string; seat?: Seat; state?: GameState | null; version?: number };
    if (res.status === 'ok') {
      return { ok: true, seat: res.seat!, state: res.state ?? null, version: res.version ?? 0 };
    }
    return { ok: false, error: res.status as 'not_found' | 'full' | 'expired' };
  }

  async saveSnapshot(code: string, state: GameState, version: number): Promise<void> {
    const sb = await signedIn();
    const { error } = await sb
      .from('rooms')
      .update({ state, version })
      .eq('code', code)
      .lt('version', version);
    if (error) throw error;
  }

  async learnWord(code: string, cat: string, word: string): Promise<void> {
    const sb = await signedIn();
    const { error } = await sb.rpc('learn_word', { p_code: code, p_cat: cat, p_word: word });
    if (error) throw error;
  }

  async learnedWords(): Promise<{ cat: string; word: string }[]> {
    const sb = await signedIn();
    const { data, error } = await sb.rpc('learned_words');
    if (error) throw error;
    return (data ?? []) as { cat: string; word: string }[];
  }

  async connect(code: string, seat: Seat, h: ChannelHandlers): Promise<RoomChannel> {
    const sb = await signedIn();
    const channel: RealtimeChannel = sb.channel(`room:${code}`, {
      config: { private: true, broadcast: { self: false }, presence: { key: `seat${seat}` } },
    });
    channel
      .on('broadcast', { event: 'm' }, ({ payload }) => h.onMessage(payload as NetMessage))
      .on('presence', { event: 'sync' }, () => {
        const keys = Object.keys(channel.presenceState());
        h.onPresence(([0, 1] as Seat[]).filter((s) => keys.includes(`seat${s}`)));
      });
    let joined = false;
    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          void channel.track({ seat });
          if (joined) h.onReady?.();
          joined = true;
          resolve();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          reject(err ?? new Error(status));
        }
      });
    });
    return {
      send: (msg) => void channel.send({ type: 'broadcast', event: 'm', payload: msg }),
      close: () => void sb.removeChannel(channel),
    };
  }
}
