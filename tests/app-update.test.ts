import { describe, expect, it, vi } from 'vitest';
import { checkForUpdate, isNewer } from '../src/appUpdate';

const release = (tag: string, assets = [`maydan-${tag.replace(/^v/, '')}.apk`]) =>
  vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          tag_name: tag,
          assets: assets.map((name) => ({
            name,
            browser_download_url: `https://example.org/${name}`,
          })),
        }),
        { status: 200 },
      ),
  ) as unknown as typeof fetch;

describe('version comparison', () => {
  it('compares numerically, part by part', () => {
    expect(isNewer('v0.4.1', '0.4.0')).toBe(true);
    expect(isNewer('v0.10.0', '0.9.9')).toBe(true);
    expect(isNewer('v1.0.0', '0.99.99')).toBe(true);
    expect(isNewer('v0.4.0', '0.4.0')).toBe(false);
    expect(isNewer('v0.3.9', '0.4.0')).toBe(false);
    expect(isNewer('v.0.4.0', '0.3.0')).toBe(false);
  });
});

describe('update check', () => {
  it('offers a newer release with its APK link', async () => {
    expect(await checkForUpdate('0.4.0', release('v0.4.1'))).toEqual({
      status: 'available',
      update: { version: '0.4.1', apkUrl: 'https://example.org/maydan-0.4.1.apk' },
    });
  });

  it('reports up to date for the same or an older release', async () => {
    expect(await checkForUpdate('0.4.0', release('v0.4.0'))).toEqual({ status: 'current' });
    expect(await checkForUpdate('0.4.0', release('v0.3.0'))).toEqual({ status: 'current' });
  });

  it('treats a malformed tag or a missing APK as an error', async () => {
    expect(await checkForUpdate('0.4.0', release('v.0.5.0'))).toEqual({ status: 'error' });
    expect(await checkForUpdate('0.4.0', release('v0.5.0', ['notes.txt']))).toEqual({
      status: 'error',
    });
  });

  it('treats network and HTTP failures as an error', async () => {
    const down = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect(await checkForUpdate('0.4.0', down)).toEqual({ status: 'error' });
    const limited = vi.fn(
      async () => new Response('{}', { status: 403 }),
    ) as unknown as typeof fetch;
    expect(await checkForUpdate('0.4.0', limited)).toEqual({ status: 'error' });
  });
});
