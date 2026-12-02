import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildBank } from '../src/content/bank';
import type { RawQuestion } from '../src/content/validate';
import { readContentDir } from './content-files';
import { flagSvg } from './map-ids';

const BANK = 'virtual:question-bank';
const FLAGS = 'virtual:flags';

/**
 * Exposes the question bank as `virtual:question-bank`, and the flag artwork used by its
 * flag questions as `virtual:flags` (loaded on demand).
 * Production builds contain only verified questions; drafts can be included
 * in the dev server alone by setting MAYDAN_DRAFTS=1.
 */
export function questionBank(dir = 'content'): Plugin {
  let includeDrafts = false;
  const loadBank = () => {
    const { categories, files } = readContentDir(dir);
    const questions = files.flatMap((f) =>
      Array.isArray(f.data) ? (f.data as RawQuestion[]) : [],
    );
    return { files, bank: buildBank(categories, questions, { includeDrafts }) };
  };
  return {
    name: 'maydan-question-bank',
    configResolved(config) {
      includeDrafts = config.command === 'serve' && process.env.MAYDAN_DRAFTS === '1';
    },
    resolveId: (id) => (id === BANK || id === FLAGS ? '\0' + id : undefined),
    load(id) {
      if (id !== '\0' + BANK && id !== '\0' + FLAGS) return;
      const { files, bank } = loadBank();
      for (const f of files) this.addWatchFile(resolve(dir, 'questions', f.file));
      if (id === '\0' + FLAGS) {
        const codes = [...new Set(bank.questions.flatMap((q) => (q.flag ? [q.flag] : [])))];
        const flags = Object.fromEntries(
          codes.map((c) => [c, `data:image/svg+xml;utf8,${encodeURIComponent(flagSvg(c))}`]),
        );
        return `export default ${JSON.stringify(flags)};`;
      }
      // Strip review-only fields from what ships.
      const shipped = bank.questions.map(
        ({ id, category, points, question, options, answer, map, flag }) => ({
          id,
          category,
          points,
          question,
          options,
          answer,
          ...(map ? { map } : {}),
          ...(flag ? { flag } : {}),
          verified: true,
        }),
      );
      return `export default ${JSON.stringify({ categories: bank.categories, questions: shipped })};`;
    },
  };
}
