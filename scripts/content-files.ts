import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Category } from '../src/game/types';
import type { ContentFile } from '../src/content/validate';

/** Read `categories.json` and every `questions/*.json` file under a content directory. */
export function readContentDir(dir: string): { categories: Category[]; files: ContentFile[] } {
  const categories = JSON.parse(readFileSync(join(dir, 'categories.json'), 'utf8')) as Category[];
  const qdir = join(dir, 'questions');
  const files = readdirSync(qdir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => {
      const text = readFileSync(join(qdir, file), 'utf8');
      try {
        return { file, data: JSON.parse(text) as unknown };
      } catch (e) {
        return { file, data: { parseError: String(e) } };
      }
    });
  return { categories, files };
}
