/**
 * Main API for the KML/KMZ parser.
 *
 * Usage:
 *   const kml = parseKml(xmlString);
 *   const kml = await parseKmz(buffer);
 *   kml.document.name = 'My map';
 *   kml.document.features.push({ type: 'Placemark', name: 'New', geometry: { type: 'Point', coordinates: [-99.1, 19.4, 0] } });
 *   const xml = serialize(kml);
 *   await saveKml(kml, 'out.kml');
 *   await saveKmz(kml, 'out.kmz');
 */

export { parseKml, parseCoordinates } from './parser.js';
export { serialize, formatCoordinates } from './serializer.js';
export { parseKmz, saveKmz, load } from './kmz.js';
export type {
  KmlObject,
  Document,
  Schema,
  Folder,
  Placemark,
  Feature,
  Geometry,
  Point,
  LineString,
  Polygon,
  Coordinate,
  ExtendedData,
  SimpleField,
  SaveKmzOptions,
} from './types.js';

import { parseKml } from './parser.js';
import { serialize } from './serializer.js';
import { parseKmz, saveKmz, load } from './kmz.js';
import fs from 'fs/promises';
import path from 'path';
import type { KmlObject } from './types.js';

/**
 * Saves the KML object as a .kml file to disk.
 */
export async function saveKml(kmlObj: KmlObject, filePath: string): Promise<void> {
  const xml = serialize(kmlObj);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, xml, 'utf-8');
}

export default {
  parseKml,
  parseKmz,
  serialize,
  saveKml,
  saveKmz,
  load,
};
