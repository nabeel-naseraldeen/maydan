import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { checkContent, schemaErrors } from '../src/content/validate';
import { readContentDir } from '../scripts/content-files';
import { flagIds, mapIds } from '../scripts/map-ids';

const valid = {
  id: 'history-x',
  category: 'history',
  points: 200,
  question: 'سؤال صالح؟',
  options: ['أ', 'ب', 'ج', 'د'],
  answer: 3,
  source: 'https://example.org/x',
  verified: true,
};

describe('question schema', () => {
  it('accepts a valid record', () => {
    expect(schemaErrors(valid)).toEqual([]);
  });

  it('rejects a record with 3 options', () => {
    expect(schemaErrors({ ...valid, options: ['أ', 'ب', 'ج'] })).not.toEqual([]);
  });

  it('rejects bad points, answer index and missing source', () => {
    expect(schemaErrors({ ...valid, points: 300 })).not.toEqual([]);
    expect(schemaErrors({ ...valid, answer: 4 })).not.toEqual([]);
    const { source: _source, ...noSource } = valid;
    expect(schemaErrors(noSource)).not.toEqual([]);
  });
});

describe('map questions', () => {
  const ids = mapIds();
  const file = (map: string) => [
    { file: 'history.json', data: [{ ...valid, id: 'history-map', map }] },
  ];
  const cats = [{ id: 'history', name: 'تاريخ', icon: '' }];

  it('accepts a known country id', () => {
    expect(ids.has('818')).toBe(true);
    expect(checkContent(cats, file('818'), ids)).toEqual([]);
  });

  it('rejects an unknown country id and names the question', () => {
    const errors = checkContent(cats, file('999'), ids).join('\n');
    expect(errors).toContain('[history-map]');
    expect(errors).toContain('map id');
  });

  it('rejects a malformed map field', () => {
    expect(schemaErrors({ ...valid, map: 'EG' })).not.toEqual([]);
  });
});

describe('flag and reasoning questions', () => {
  const cats = [{ id: 'history', name: 'تاريخ', icon: '' }];
  const one = (extra: object) => [
    { file: 'history.json', data: [{ ...valid, id: 'history-q', ...extra }] },
  ];

  it('accepts a known flag and rejects an unknown one', () => {
    const flags = flagIds();
    expect(checkContent(cats, one({ flag: 'jp' }), undefined, flags)).toEqual([]);
    expect(checkContent(cats, one({ flag: 'zz' }), undefined, flags).join()).toContain('flag "zz"');
  });

  it('allows a reasoning question without a source, but no other question', () => {
    const { source: _s, ...noSource } = valid;
    expect(schemaErrors({ ...noSource, reasoning: true })).toEqual([]);
    expect(schemaErrors(noSource)).not.toEqual([]);
  });

  it('accepts the 800 level', () => {
    expect(schemaErrors({ ...valid, points: 800 })).toEqual([]);
  });
});

describe('content check', () => {
  it('passes on valid content', () => {
    const { categories, files } = readContentDir('tests/fixtures/valid');
    expect(checkContent(categories, files)).toEqual([]);
  });

  it('names each offending question id in the broken fixture', () => {
    const { categories, files } = readContentDir('tests/fixtures/broken');
    const errors = checkContent(categories, files).join('\n');
    for (const id of [
      'history-bad-three-options',
      'history-dup',
      'history-no-source',
      'history-http-source',
      'history-same-options',
    ]) {
      expect(errors).toContain(`[${id}]`);
    }
    expect(errors).toContain('duplicate id');
    expect(errors).toContain('options must be distinct');
  });

  it('the CLI exits non-zero on broken content and zero on valid content', () => {
    const run = (dir: string) => {
      try {
        execFileSync('npx', ['tsx', 'scripts/check-content.ts', dir], { stdio: 'pipe' });
        return 0;
      } catch (e) {
        return (e as { status: number }).status;
      }
    };
    expect(run('tests/fixtures/broken')).toBe(1);
    expect(run('tests/fixtures/valid')).toBe(0);
  }, 30_000);
});
