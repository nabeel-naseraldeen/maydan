/**
 * Validates the question bank: schema, unique ids, distinct options, https source.
 * Usage: npm run check:content [-- <content-dir>]
 */
import { checkContent, type RawQuestion } from '../src/content/validate';
import { readContentDir } from './content-files';
import { flagIds, mapIds } from './map-ids';

const dir = process.argv[2] ?? 'content';
const { categories, files } = readContentDir(dir);
const errors = checkContent(categories, files, mapIds(), flagIds());

if (errors.length > 0) {
  console.error(`Content check failed (${errors.length} problem(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const all = files.flatMap((f) => f.data as RawQuestion[]);
console.log(`Content OK: ${all.length} questions in ${files.length} file(s).`);
for (const c of categories) {
  const tiers = [200, 400, 600, 800].map((p) => {
    const qs = all.filter((q) => q.category === c.id && q.points === p);
    return `${p}: ${qs.filter((q) => q.verified).length}/${qs.length}`;
  });
  console.log(`  ${c.id.padEnd(11)} verified/total  ${tiers.join('  ')}`);
}
