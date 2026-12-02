/**
 * Confirms every question's source page exists (follows redirects). Supports pages on any
 * Wikimedia wiki (Wikipedia, Wiktionary, Wikiquote) in any language.
 * Needs internet access; runs in GitHub Actions (sources.yml).
 * Usage: npm run check:sources
 */
import type { RawQuestion } from '../src/content/validate';
import { readContentDir } from './content-files';

const { files } = readContentDir(process.argv[2] ?? 'content');
const questions = files.flatMap((f) => f.data as RawQuestion[]);
const WIKI = /^https:\/\/([a-z-]+\.(?:wikipedia|wiktionary|wikiquote)\.org)\/wiki\/(.+)$/;

/** host -> title -> question ids */
const byHost = new Map<string, Map<string, string[]>>();
const other: string[] = [];
let reasoning = 0;
for (const q of questions) {
  if (!q.source) {
    if (q.reasoning) reasoning++;
    continue;
  }
  const m = WIKI.exec(q.source);
  if (!m) {
    other.push(`${q.id}: ${q.source}`);
    continue;
  }
  const title = decodeURIComponent(m[2]).replace(/_/g, ' ');
  const titles = byHost.get(m[1]) ?? new Map<string, string[]>();
  titles.set(title, [...(titles.get(title) ?? []), q.id]);
  byHost.set(m[1], titles);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetch politely: pause between requests and back off when rate-limited. */
async function politeFetch(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    await sleep(attempt === 0 ? 500 : 2000 * 2 ** attempt);
    const res = await fetch(url, { headers: { 'User-Agent': 'maydan-content-check/1.0' } });
    if (res.status !== 429 && res.status < 500) return res;
    if (attempt >= 5) return res;
    console.log(`HTTP ${res.status}, retrying…`);
  }
}

const missing: string[] = [];
let checked = 0;
for (const [host, titles] of byHost) {
  const list = [...titles.keys()];
  for (let i = 0; i < list.length; i += 50) {
    const batch = list.slice(i, i + 50);
    const url =
      `https://${host}/w/api.php?action=query&format=json&formatversion=2&redirects=1&titles=` +
      encodeURIComponent(batch.join('|'));
    const res = await politeFetch(url);
    if (!res.ok) throw new Error(`${host} API returned ${res.status}`);
    const data = (await res.json()) as {
      query: {
        pages: { title: string; missing?: boolean; invalid?: boolean }[];
        normalized?: { from: string; to: string }[];
        redirects?: { from: string; to: string }[];
      };
    };
    const back = new Map<string, string>();
    for (const r of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) {
      back.set(r.to, back.get(r.from) ?? r.from);
    }
    for (const p of data.query.pages) {
      if (p.missing || p.invalid) {
        const original = back.get(p.title) ?? p.title;
        missing.push(
          `${host}: ${original} (used by ${(titles.get(original) ?? ['?']).join(', ')})`,
        );
      }
    }
    checked += batch.length;
  }
}

if (other.length) console.log(`Non-wiki sources (not checked):\n  ${other.join('\n  ')}`);
console.log(`Reasoning questions without a source: ${reasoning}`);
if (missing.length) {
  console.error(`Missing source pages (${missing.length}):\n  ${missing.join('\n  ')}`);
  process.exit(1);
}
console.log(`All ${checked} source pages exist (${[...byHost.keys()].join(', ')}).`);
