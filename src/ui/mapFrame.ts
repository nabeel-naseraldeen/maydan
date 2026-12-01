import { geoBounds, geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import type { Feature } from 'geojson';

export const MAP_W = 600;
export const MAP_H = 360;

/**
 * Projection that shows `target` with plenty of surroundings. The projection is rotated to
 * the country's longitude so frames never wrap across the date line.
 */
export function mapProjection(target: Feature): GeoProjection {
  const [[x0, y0], [x1, y1]] = geoBounds(target);
  const width = x1 >= x0 ? x1 - x0 : x1 + 360 - x0; // bounds may cross the antimeridian
  const cx = x0 + width / 2;
  const cy = (y0 + y1) / 2;
  const dx = Math.min(Math.max(width * 2.4, 26), 170);
  const dy = Math.max((y1 - y0) * 2.4, 16);
  return geoMercator()
    .rotate([-cx, 0])
    .fitExtent(
      [
        [4, 4],
        [MAP_W - 4, MAP_H - 4],
      ],
      {
        type: 'FeatureCollection',
        features: [
          // the whole country, plus a padded frame around it
          target,
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'MultiPoint',
              coordinates: [
                [cx - dx / 2, Math.max(cy - dy / 2, -84)],
                [cx + dx / 2, Math.min(cy + dy / 2, 84)],
              ],
            },
          },
        ],
      },
    );
}

/** Pixel bounds of `target` inside the map frame. */
export function targetBox(target: Feature): [[number, number], [number, number]] {
  return geoPath(mapProjection(target)).bounds(target);
}
