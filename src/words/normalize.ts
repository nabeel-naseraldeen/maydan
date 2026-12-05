/**
 * One spelling for comparing Arabic words: no diacritics or tatweel, one alef,
 * ة as ه, ى as ي, ؤ/ئ as و/ي, Arabic letters and single spaces only.
 */
export function normalizeWord(raw: string): string {
  return raw
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^ء-ي ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The comparison key: normalized, with «ال» taken off the front of each word. */
export function wordKey(raw: string): string {
  return normalizeWord(raw)
    .split(' ')
    .map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w))
    .join(' ');
}

/** Does the answer start with the round's letter (with or without «ال»)? */
export function startsWithLetter(raw: string, letter: string): boolean {
  const l = normalizeWord(letter);
  const n = normalizeWord(raw);
  return !!n && (n.startsWith(l) || wordKey(raw).startsWith(l));
}

/** Edit distance, stopping early once it passes `max`. */
export function within(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}
