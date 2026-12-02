import { readFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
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

/** Country codes that have flag artwork (flag-icons, 4:3). */
export function flagIds(): Set<string> {
  const require = createRequire(import.meta.url);
  const dir = dirname(require.resolve('flag-icons/package.json')) + '/flags/4x3';
  return new Set(readdirSync(dir).flatMap((f) => (f.endsWith('.svg') ? [f.slice(0, -4)] : [])));
}

/** SVG markup of a flag. */
export function flagSvg(code: string): string {
  const require = createRequire(import.meta.url);
  return readFileSync(
    dirname(require.resolve('flag-icons/package.json')) + `/flags/4x3/${code}.svg`,
    'utf8',
  );
}
