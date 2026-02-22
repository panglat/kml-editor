/**
 * Example usage of the KML/KMZ parser:
 * - Load KML
 * - Modify properties (document, placemarks, coordinates)
 * - Save as .kml and .kmz
 */

import { load, saveKml, saveKmz, serialize, parseKml } from '../src/index.js';
import type { Folder, Placemark } from '../src/types.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const samplePath = path.join(__dirname, 'sample.kml');
const outKml = path.join(__dirname, 'out.kml');
const outKmz = path.join(__dirname, 'out.kmz');

async function main() {
  console.log('--- Load KML from file ---');
  const kml = await load(samplePath);
  console.log('Document name:', kml.document.name);
  console.log('Schemas:', kml.document.schemas?.length ?? 0);
  console.log('Features:', kml.document.features?.length ?? 0);

  console.log('\n--- Inspect elements ---');
  kml.document.features?.forEach((f, i) => {
    console.log(`  [${i}] ${f.type}: ${f.name ?? '(no name)'}`);
    if (f.type === 'Folder' && f.features) {
      f.features.forEach((pf, j) => console.log(`      [${j}] ${pf.type}: ${pf.name}`));
    }
    if (f.type === 'Placemark' && f.geometry) {
      const coordCount = Array.isArray(f.geometry.coordinates)
        ? (f.geometry.coordinates as unknown[]).length
        : 1;
      console.log(`      geometry: ${f.geometry.type}`, coordCount, 'coord(s)');
    }
  });

  console.log('\n--- Modify properties ---');
  kml.document.name = 'KML edited with kml-editor';
  kml.document.description = 'Updated description';

  const folder = kml.document.features?.find((f) => f.type === 'Folder') as Folder | undefined;
  if (folder?.features?.[0]) {
    folder.features[0].name = 'Torre Eiffel (edited)';
    folder.features[0].description = 'Paris, France - modified point';
  }

  const linePlacemark = kml.document.features?.find(
    (f): f is Placemark =>
      f.type === 'Placemark' && f.geometry?.type === 'LineString'
  );
  if (linePlacemark?.geometry?.type === 'LineString' && linePlacemark.geometry.coordinates) {
    linePlacemark.geometry.coordinates.push([-99.12, 19.43, 0]);
    console.log(
      '  Added one point to LineString. Total:',
      linePlacemark.geometry.coordinates.length
    );
  }

  console.log('\n--- Add new Placemark ---');
  kml.document.features = kml.document.features ?? [];
  kml.document.features.push({
    type: 'Placemark',
    name: 'New point from code',
    description: 'Added by usage.ts',
    geometry: {
      type: 'Point',
      coordinates: [-99.18, 19.35, 0],
    },
  });
  const placemarkCount =
    kml.document.features.filter((f) => f.type === 'Placemark').length +
    (folder?.features?.length ?? 0);
  console.log('  Total placemarks in document:', placemarkCount);

  console.log('\n--- Serialize to XML ---');
  const xml = serialize(kml);
  console.log('  XML length:', xml.length, 'characters');

  console.log('\n--- Save out.kml and out.kmz ---');
  await saveKml(kml, outKml);
  await saveKmz(kml, outKmz);
  console.log('  Saved:', outKml);
  console.log('  Saved:', outKmz);

  console.log('\n--- Verify: re-parse saved KML ---');
  const xmlFromFile = await fs.readFile(outKml, 'utf-8');
  const parsedAgain = parseKml(xmlFromFile);
  console.log('  Document name (re-parsed):', parsedAgain.document.name);
  console.log('  OK.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
