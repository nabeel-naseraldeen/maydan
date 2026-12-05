import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalBackend } from '../src/net/local';

/** The local test backend follows the same rules as the server functions. */
describe('friends', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('adds by code, invites to a free room, and keeps the head-to-head record', async () => {
    const a = new LocalBackend('a');
    const b = new LocalBackend('b');
    const c = new LocalBackend('c');
    const codeA = await a.friends.hello('هدى');
    const codeB = await b.friends.hello('علي');
    await c.friends.hello('سارة');
    expect(codeA).toMatch(/^[A-Z2-9]{6}$/);
    expect(await a.friends.hello('هدى')).toBe(codeA);

    expect(await a.friends.add('ZZZZZZ')).toBe('not_found');
    expect(await a.friends.add(codeA)).toBe('self');
    expect(await a.friends.add(codeB.toLowerCase())).toBe('ok');
    expect(await a.friends.add(codeB)).toBe('already');
    expect((await b.friends.list()).map((f) => [f.name, f.online])).toEqual([['هدى', true]]);

    await a.createRoom('FAAA', null as never);
    const bId = (await a.friends.list())[0].id;
    expect(await a.friends.invite(bId, 'FAAA', 'hand')).toBe(true);
    expect(await a.friends.invite(bId, 'NOPE', 'hand')).toBe(false);
    expect(await b.friends.invites()).toMatchObject([
      { fromName: 'هدى', room: 'FAAA', game: 'hand' },
    ]);
    expect(await c.friends.invites()).toEqual([]);
    await b.joinRoom('FAAA');
    expect(await b.friends.invites()).toEqual([]); // the seat is taken

    await b.friends.recordMatch('FAAA', 'hand', 1); // only the host records
    await a.friends.recordMatch('FAAA', 'hand', 1);
    await a.friends.recordMatch('FAAA', 'hand', 0); // once a minute
    expect((await a.friends.list())[0]).toMatchObject({ wins: 0, losses: 1, draws: 0 });
    expect((await b.friends.list())[0]).toMatchObject({ wins: 1, losses: 0 });

    await c.createRoom('FBBB', null as never);
    await b.joinRoom('FBBB');
    expect(await c.friends.addFromRoom('FBBB')).toBe('ok');
    expect(await a.friends.addFromRoom('FBBB')).toBe('not_found');
    await b.friends.remove((await b.friends.list()).find((f) => f.name === 'سارة')!.id);
    expect(await c.friends.list()).toEqual([]);
  });
});
