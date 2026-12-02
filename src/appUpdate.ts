/** Where the Android app looks for newer releases (public repository, no token needed). */
export const LATEST_RELEASE_URL =
  'https://api.github.com/repos/nabeel-naseraldeen/maydan/releases/latest';

export interface AvailableUpdate {
  version: string;
  /** Direct download link of the APK. */
  apkUrl: string;
}

export type UpdateCheck =
  { status: 'available'; update: AvailableUpdate } | { status: 'current' } | { status: 'error' };

const parse = (v: string): number[] | null => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v.trim());
  return m ? m.slice(1).map(Number) : null;
};

/** true if `a` is a higher version than `b` (both MAJOR.MINOR.PATCH, optional leading v). */
export function isNewer(a: string, b: string): boolean {
  const x = parse(a);
  const y = parse(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

interface ReleaseJson {
  tag_name?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  assets?: { name?: unknown; browser_download_url?: unknown }[];
}

/** Ask GitHub for the latest release and compare it with the installed version. */
export async function checkForUpdate(
  installed: string,
  fetchImpl: typeof fetch = fetch,
): Promise<UpdateCheck> {
  try {
    const res = await fetchImpl(LATEST_RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return { status: 'error' };
    const rel = (await res.json()) as ReleaseJson;
    if (typeof rel.tag_name !== 'string' || !parse(rel.tag_name)) return { status: 'error' };
    if (!isNewer(rel.tag_name, installed)) return { status: 'current' };
    const version = rel.tag_name.replace(/^v/, '');
    const asset = rel.assets?.find((a) => a.name === `maydan-${version}.apk`);
    if (!asset || typeof asset.browser_download_url !== 'string') return { status: 'error' };
    return { status: 'available', update: { version, apkUrl: asset.browser_download_url } };
  } catch {
    return { status: 'error' };
  }
}
