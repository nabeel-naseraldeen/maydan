import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildBank } from '../src/content/bank';
import type { RawQuestion } from '../src/content/validate';
import { readContentDir } from './content-files';

const ID = 'virtual:question-bank';
const RESOLVED = '\0' + ID;

/**
 * Exposes the question bank as `virtual:question-bank`.
 * Production builds contain only verified questions; drafts can be included
 * in the dev server alone by setting MAYDAN_DRAFTS=1.
 */
export function questionBank(dir = 'content'): Plugin {
  let includeDrafts = false;
  return {
    name: 'maydan-question-bank',
    configResolved(config) {
      includeDrafts = config.command === 'serve' && process.env.MAYDAN_DRAFTS === '1';
    },
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return;
      const { categories, files } = readContentDir(dir);
      for (const f of files) this.addWatchFile(resolve(dir, 'questions', f.file));
      const questions = files.flatMap((f) =>
        Array.isArray(f.data) ? (f.data as RawQuestion[]) : [],
      );
      const bank = buildBank(categories, questions, { includeDrafts });
      // Strip review-only fields from what ships.
      const shipped = bank.questions.map(
        ({ id, category, points, question, options, answer, map }) => ({
          id,
          category,
          points,
          question,
          options,
          answer,
          ...(map ? { map } : {}),
          verified: true,
          source: '',
        }),
      );
      return `export default ${JSON.stringify({ categories: bank.categories, questions: shipped })};`;
    },
  };
}
