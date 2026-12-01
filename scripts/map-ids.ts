import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/** Country ids available in the bundled map (world-atlas countries-110m). */
export function mapIds(): Set<string> {
  const require = createRequire(import.meta.url);
  const atlas = JSON.parse(
    readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'),
  ) as {
    objects: { countries: { geometries: { id?: string }[] } };
  };
  return new Set(atlas.objects.countries.geometries.flatMap((g) => (g.id ? [g.id] : [])));
}
