/**
 * Read and write KMZ files (ZIP containing doc.kml or another .kml).
 */

import JSZip from 'jszip';
import { parseKml } from './parser.js';
import { serialize } from './serializer.js';
import type { KmlObject, SaveKmzOptions } from './types.js';

const DEFAULT_KML_NAME = 'doc.kml';

/**
 * Finds the first .kml file inside the ZIP (preferring doc.kml).
 */
function findKmlFile(zip: JSZip): string | null {
  const names = Object.keys(zip.files);
  const kmlNames = names.filter((n) => n.toLowerCase().endsWith('.kml'));
  if (kmlNames.length === 0) return null;
  const preferred = kmlNames.find((n) => n.toLowerCase() === DEFAULT_KML_NAME);
  return preferred ?? kmlNames[0];
}

/**
 * Parses a KMZ file (buffer or ArrayBuffer).
 */
export async function parseKmz(
  buffer: Buffer | ArrayBuffer | Uint8Array
): Promise<KmlObject> {
  const zip = await JSZip.loadAsync(buffer);
  const kmlPath = findKmlFile(zip);
  if (!kmlPath) throw new Error('KMZ file does not contain a .kml file');
  const file = zip.files[kmlPath];
  const xmlString = await file.async('string');
  return parseKml(xmlString);
}

/**
 * Saves the KML object as a .kmz file (ZIP with doc.kml inside).
 */
export async function saveKmz(
  kmlObj: KmlObject,
  filePath: string,
  options: SaveKmzOptions = {}
): Promise<void> {
  const fs = await import('fs/promises');
  const path = await import('path');
  const xml = serialize(kmlObj);
  const zip = new JSZip();
  zip.file(DEFAULT_KML_NAME, xml, {
    compression: options.compression ?? 'DEFLATE',
  });
  const blob = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, blob);
}

/**
 * Loads and parses a .kml or .kmz file from disk.
 */
export async function load(filePath: string): Promise<KmlObject> {
  const fs = await import('fs/promises');
  const path = await import('path');
  const ext = path.extname(filePath).toLowerCase();
  const buffer = await fs.readFile(filePath);
  if (ext === '.kmz') return parseKmz(buffer);
  return parseKml(buffer.toString('utf-8'));
}
