import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection } from 'geojson';
import { MAP_H, MAP_W, targetBox } from '../src/ui/mapFrame';
import { readContentDir } from '../scripts/content-files';
import type { RawQuestion } from '../src/content/validate';

const require = createRequire(import.meta.url);
const atlas = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'));
const countries = feature(atlas, atlas.objects.countries) as unknown as FeatureCollection;
const mapQuestions = readContentDir('content')
  .files.flatMap((f) => f.data as RawQuestion[])
  .filter((q) => q.map);

describe('map framing', () => {
  it('has map questions to check', () => {
    expect(mapQuestions.length).toBeGreaterThanOrEqual(30);
  });

  for (const q of mapQuestions) {
    it(`${q.id} (${q.options[q.answer]}) is fully visible and recognisably sized`, () => {
      const target = countries.features.find((f) => String(f.id) === q.map) as Feature;
      const [[x0, y0], [x1, y1]] = targetBox(target);
      expect(x0).toBeGreaterThanOrEqual(0);
      expect(y0).toBeGreaterThanOrEqual(0);
      expect(x1).toBeLessThanOrEqual(MAP_W);
      expect(y1).toBeLessThanOrEqual(MAP_H);
      // the country takes up a visible part of the frame, but leaves room for neighbours
      expect(Math.max((x1 - x0) / MAP_W, (y1 - y0) / MAP_H)).toBeGreaterThan(0.15);
      expect(Math.max((x1 - x0) / MAP_W, (y1 - y0) / MAP_H)).toBeLessThan(0.9);
    });
  }
});
