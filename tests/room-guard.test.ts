import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalBackend } from '../src/net/local';
import { roomGame, type RoomState } from '../src/net/types';
import { newLobby, viewFor } from '../src/hand';
import { newULobby, uViewFor } from '../src/u';
import type { GameState } from '../src/game';

describe('routing rooms by game', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends a room of an unknown game to the update screen, not the quiz', async () => {
    const host = new LocalBackend('a');
    const guest = new LocalBackend('b');
    const future = { game: 'future', phase: 'lobby' } as unknown as GameState;
    expect(await host.createRoom('ABCDEF', future)).toBe(true);
    const res = await guest.joinRoom('ABCDEF');
    expect(res.ok).toBe(true);
    if (res.ok) expect(roomGame(res.state)).toBe('unknown');
  });

  it('knows Hand, U and quiz rooms', () => {
    expect(roomGame(viewFor(newLobby(['a', '']), 1) as RoomState)).toBe('hand');
    expect(roomGame(uViewFor(newULobby(['a', '']), 1))).toBe('u');
    expect(roomGame(null)).toBe('quiz');
    expect(roomGame({ phase: 'lobby' } as unknown as RoomState)).toBe('quiz');
  });
});
