import { createContext } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Seat } from '../game';
import type { AddFriendResult, Friend, FriendsApi, GameId, Invite } from '../net/types';

export interface FriendsData {
  /** My friend code, once the server answered. */
  code: string | null;
  friends: Friend[];
  invites: Invite[];
  refresh(): void;
  add(code: string): Promise<AddFriendResult>;
  addFromRoom(room: string): Promise<AddFriendResult>;
  remove(id: string): Promise<void>;
  invite(id: string, room: string, game: GameId): Promise<boolean>;
  dismiss(id: string): void;
}

/** Shared by the home screen, the friends screen and the waiting room. */
export const FriendsContext = createContext<FriendsData | null>(null);

const POLL_MS = 15_000;

/**
 * Keeps my friends list, the invites waiting for me and the online dot fresh.
 * Polls only while `active` (screens that show friends) and the app is visible.
 */
export function useFriendsData(
  api: FriendsApi | undefined,
  name: string,
  active: boolean,
): FriendsData | null {
  const [code, setCode] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const nameRef = useRef(name);
  nameRef.current = name;

  const refresh = useCallback(() => {
    if (!api || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    // network trouble only means the list is a little old
    api
      .hello(nameRef.current.trim())
      .then(setCode)
      .then(() => Promise.all([api.list(), api.invites()]))
      .then(([f, i]) => {
        setFriends(f);
        setInvites(i);
      })
      .catch(() => {});
  }, [api]);

  useEffect(() => {
    if (!api || !active) return;
    refresh();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, POLL_MS);
    const onShow = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [api, active, refresh]);

  // a changed name reaches friends a moment after typing stops
  const firstName = useRef(true);
  useEffect(() => {
    if (firstName.current) return void (firstName.current = false);
    if (!active) return;
    const id = setTimeout(refresh, 1200);
    return () => clearTimeout(id);
  }, [name]);

  if (!api) return null;
  const after = <T>(p: Promise<T>): Promise<T> =>
    p.then((r) => {
      refresh();
      return r;
    });
  return {
    code,
    friends,
    invites,
    refresh,
    add: (c) => after(api.add(c)),
    addFromRoom: (room) => after(api.addFromRoom(room)),
    remove: (id) => after(api.remove(id)),
    invite: (id, room, game) => api.invite(id, room, game),
    dismiss: (id) => {
      setInvites((cur) => cur.filter((i) => i.id !== id));
      api.dismiss(id).catch(() => {});
    },
  };
}

/**
 * The host records each finished online match once, for the head-to-head record.
 * A match that had already ended when this screen opened (a resumed room) is not
 * recorded again.
 */
export function useRecordMatch(
  api: FriendsApi | undefined,
  room: string,
  game: GameId,
  seat: Seat | undefined,
  ended: boolean,
  winner: Seat | 'draw' | null,
): void {
  const sawPlay = useRef(false);
  useEffect(() => {
    if (!ended) {
      sawPlay.current = true;
      return;
    }
    if (!api || seat !== 0 || !sawPlay.current || winner === null) return;
    sawPlay.current = false;
    api.recordMatch(room, game, winner === 'draw' ? null : winner).catch(() => {});
  }, [ended]);
}
