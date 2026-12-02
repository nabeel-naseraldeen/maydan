import Ajv from 'ajv';
import schema from '../../content/question.schema.json';
import type { Category } from '../game/types';

export interface RawQuestion {
  id: string;
  category: string;
  points: 200 | 400 | 600 | 800;
  question: string;
  options: string[];
  answer: number;
  /** Required unless `reasoning` is true. */
  source?: string;
  verified: boolean;
  note?: string;
  map?: string;
  flag?: string;
  /** Riddles and maths/logic: the answer follows from reasoning alone, no source needed. */
  reasoning?: boolean;
}

export interface ContentFile {
  /** File name, e.g. `history.json`. */
  file: string;
  data: unknown;
}

const ajv = new Ajv({ allErrors: true });
const validateRecord = ajv.compile(schema);

/** Validate a single record against the JSON schema; returns error messages. */
export function schemaErrors(record: unknown): string[] {
  if (validateRecord(record)) return [];
  return (validateRecord.errors ?? []).map(
    (e) => `${e.instancePath || '(record)'} ${e.message ?? 'invalid'}`,
  );
}

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();

/**
 * Check all question files. Every error names the file and the offending question id.
 */
export function checkContent(
  categories: Category[],
  files: ContentFile[],
  mapIds?: ReadonlySet<string>,
  flagIds?: ReadonlySet<string>,
): string[] {
  const errors: string[] = [];
  const catIds = new Set(categories.map((c) => c.id));
  const seen = new Map<string, string>();

  for (const { file, data } of files) {
    const fileCat = file.replace(/\.json$/, '');
    if (!catIds.has(fileCat)) errors.push(`${file}: unknown category "${fileCat}"`);
    if (!Array.isArray(data)) {
      errors.push(`${file}: must contain a JSON array of questions`);
      continue;
    }
    data.forEach((rec, i) => {
      const id =
        rec && typeof rec === 'object' && typeof (rec as RawQuestion).id === 'string'
          ? (rec as RawQuestion).id
          : `#${i}`;
      const where = `${file} [${id}]`;
      for (const msg of schemaErrors(rec)) errors.push(`${where}: ${msg}`);
      const q = rec as Partial<RawQuestion>;
      if (typeof q.id === 'string') {
        if (seen.has(q.id)) errors.push(`${where}: duplicate id (also in ${seen.get(q.id)})`);
        else seen.set(q.id, file);
      }
      if (q.category !== undefined && q.category !== fileCat) {
        errors.push(`${where}: category "${q.category}" does not match file "${fileCat}"`);
      }
      if (typeof q.map === 'string' && mapIds && !mapIds.has(q.map)) {
        errors.push(`${where}: map id "${q.map}" is not a country in the map data`);
      }
      if (typeof q.flag === 'string' && flagIds && !flagIds.has(q.flag)) {
        errors.push(`${where}: flag "${q.flag}" has no flag artwork`);
      }
      if (Array.isArray(q.options)) {
        const normalized = q.options.map((o) => (typeof o === 'string' ? norm(o) : o));
        if (new Set(normalized).size !== normalized.length) {
          errors.push(`${where}: options must be distinct`);
        }
      }
    });
  }
  return errors;
}
