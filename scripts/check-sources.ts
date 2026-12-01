/**
 * Confirms every question's Wikipedia source page exists (follows redirects).
 * Needs internet access to en.wikipedia.org; runs in GitHub Actions (sources.yml).
 * Usage: npm run check:sources
 */
import type { RawQuestion } from '../src/content/validate';
import { readContentDir } from './content-files';

const { files } = readContentDir(process.argv[2] ?? 'content');
const questions = files.flatMap((f) => f.data as RawQuestion[]);
const byTitle = new Map<string, string[]>();
const other: string[] = [];
for (const q of questions) {
  const m = /^https:\/\/en\.wikipedia\.org\/wiki\/(.+)$/.exec(q.source);
  if (!m) {
    other.push(`${q.id}: ${q.source}`);
    continue;
  }
  const title = decodeURIComponent(m[1]).replace(/_/g, ' ');
  byTitle.set(title, [...(byTitle.get(title) ?? []), q.id]);
}

const titles = [...byTitle.keys()];
const missing: string[] = [];
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&titles=' +
    encodeURIComponent(batch.join('|'));
  const res = await fetch(url, { headers: { 'User-Agent': 'maydan-content-check/1.0' } });
  if (!res.ok) throw new Error(`Wikipedia API returned ${res.status}`);
  const data = (await res.json()) as {
    query: {
      pages: { title: string; missing?: boolean; invalid?: boolean }[];
      normalized?: { from: string; to: string }[];
      redirects?: { from: string; to: string }[];
    };
  };
  for (const r of data.query.redirects ?? []) console.log(`redirect: ${r.from} -> ${r.to}`);
  const back = new Map<string, string>();
  for (const r of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) {
    back.set(r.to, back.get(r.from) ?? r.from);
  }
  for (const p of data.query.pages) {
    if (p.missing || p.invalid) {
      const original = back.get(p.title) ?? p.title;
      missing.push(`${original} (used by ${(byTitle.get(original) ?? ['?']).join(', ')})`);
    }
  }
}

if (other.length) console.log(`Non-Wikipedia sources (not checked):\n  ${other.join('\n  ')}`);
if (missing.length) {
  console.error(`Missing source pages (${missing.length}):\n  ${missing.join('\n  ')}`);
  process.exit(1);
}
console.log(`All ${titles.length} Wikipedia source pages exist.`);
