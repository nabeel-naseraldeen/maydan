const KEY = 'maydan.seen';
export const SEEN_LIMIT = 400;

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Question ids this device has seen recently (most recent last). */
export function recentlySeen(): string[] {
  return read();
}

export function markSeen(ids: string[]): void {
  const list = read().filter((id) => !ids.includes(id));
  list.push(...ids);
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(-SEEN_LIMIT)));
  } catch {
    // storage unavailable: forgetting seen questions is harmless
  }
}
