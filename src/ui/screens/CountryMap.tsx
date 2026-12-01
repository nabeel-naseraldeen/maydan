import { useEffect, useState } from 'preact/hooks';
import { geoCentroid, geoPath } from 'd3-geo';
import { MAP_H as H, MAP_W as W, mapProjection } from '../mapFrame';
import type { Feature, FeatureCollection, Geometry } from 'geojson';

type Countries = FeatureCollection<Geometry, { name: string }>;

let cache: Promise<Countries> | null = null;

/** Country shapes (Natural Earth 1:110m via world-atlas), loaded on first use and cached. */
export function loadCountries(): Promise<Countries> {
  cache ??= Promise.all([
    import('world-atlas/countries-110m.json'),
    import('topojson-client'),
  ]).then(([atlas, topo]) => {
    const topology = (atlas.default ?? atlas) as unknown as Parameters<typeof topo.feature>[0];
    const object = (
      topology as unknown as { objects: { countries: Parameters<typeof topo.feature>[1] } }
    ).objects.countries;
    return topo.feature(topology, object) as unknown as Countries;
  });
  return cache;
}

/** SVG map of the region around country `id` (ISO 3166-1 numeric), with that country highlighted. */
export function CountryMap({ id }: { id: string }) {
  const [countries, setCountries] = useState<Countries | null>(null);
  useEffect(() => {
    let live = true;
    void loadCountries().then((c) => live && setCountries(c));
    return () => {
      live = false;
    };
  }, []);

  if (!countries) return <div class="map map-loading" aria-hidden="true" />;
  const target = countries.features.find((f) => String(f.id) === id) as Feature | undefined;
  if (!target) return null;

  const projection = mapProjection(target);
  const path = geoPath(projection);
  const area = path.area(target);
  const [mx, my] = projection(geoCentroid(target)) ?? [W / 2, H / 2];

  return (
    <svg class="map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="خريطة">
      <rect width={W} height={H} class="map-sea" />
      {countries.features.map((f) =>
        f === target ? null : <path key={String(f.id)} d={path(f) ?? ''} class="map-land" />,
      )}
      <path d={path(target) ?? ''} class="map-target" />
      {area < 300 && <circle cx={mx} cy={my} r={18} class="map-marker" />}
    </svg>
  );
}
