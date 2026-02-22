/**
 * Parses KML XML into a normalized JavaScript object.
 * Supports: Schema, Folder, Placemark, LineString, Point and common Feature properties.
 */

import { XMLParser } from 'fast-xml-parser';
import type {
  KmlObject,
  Document,
  Schema,
  Folder,
  Placemark,
  Point,
  LineString,
  Polygon,
  ExtendedData,
  Coordinate,
  Feature,
  NetworkLink,
  GroundOverlay,
  ScreenOverlay,
  PhotoOverlay,
} from './types.js';

/** Raw parsed XML node (parser output) */
type ParsedNode = Record<string, unknown>;

/**
 * Parses a KML coordinates string (lon,lat[,alt] separated by spaces or newlines).
 */
export function parseCoordinates(str: string): Coordinate[] {
  if (!str || typeof str !== 'string') return [];
  return str
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tuple) => {
      const parts = tuple.split(',').map(Number);
      return [parts[0], parts[1], parts[2]];
    });
}

/**
 * Normalizes a value that may come as string or object { "#text": "..." } from the parser.
 */
function text(el: unknown): string | undefined {
  if (el == null) return undefined;
  if (typeof el === 'string') return el.trim() || undefined;
  if (typeof el === 'object' && el !== null && '#text' in el)
    return String((el as { '#text': unknown })['#text']).trim() || undefined;
  return undefined;
}

/**
 * Ensures value is an array (parser may return a single object or array).
 */
function asArray<T>(val: T | T[] | null | undefined): T[] {
  if (val == null) return [];
  return Array.isArray(val) ? val : [val];
}

function parseSchema(node: ParsedNode): Schema | null {
  if (!node) return null;
  const name = (node['@_name'] ?? node['@_id']) as string | undefined;
  const id = node['@_id'] as string | undefined;
  const simpleFields = asArray(node.SimpleField as ParsedNode[] | ParsedNode | undefined).map(
    (f: ParsedNode) => ({
      name: f['@_name'] as string,
      type: (f['@_type'] as string) || 'string',
      displayName: text(f.displayName),
    })
  );
  return { type: 'Schema', id, name, SimpleField: simpleFields };
}

function parsePoint(node: ParsedNode): Point | null {
  if (!node) return null;
  const coords = parseCoordinates(text(node.coordinates) ?? '');
  const point: Point = {
    type: 'Point',
    coordinates: coords[0] ?? [0, 0, 0],
  };
  if (node.extrude != null) point.extrude = text(node.extrude) === '1';
  if (node.altitudeMode != null) point.altitudeMode = text(node.altitudeMode);
  if (node['gx:altitudeMode'] != null) point.altitudeMode = text(node['gx:altitudeMode']);
  return point;
}

function parseLineString(node: ParsedNode): LineString | null {
  if (!node) return null;
  const coords = parseCoordinates(text(node.coordinates) ?? '');
  const line: LineString = {
    type: 'LineString',
    coordinates: coords,
  };
  if (node.extrude != null) line.extrude = text(node.extrude) === '1';
  if (node.tessellate != null) line.tessellate = text(node.tessellate) === '1';
  if (node.altitudeMode != null) line.altitudeMode = text(node.altitudeMode);
  if (node['gx:altitudeMode'] != null) line.altitudeMode = text(node['gx:altitudeMode']);
  return line;
}

function parseGeometry(node: ParsedNode): Point | LineString | Polygon | undefined {
  if (!node) return undefined;
  if (node.Point) return parsePoint(node.Point as ParsedNode) ?? undefined;
  if (node.LineString) return parseLineString(node.LineString as ParsedNode) ?? undefined;
  if (node.Polygon) {
    const outer = (node.Polygon as ParsedNode)?.outerBoundaryIs as ParsedNode | undefined;
    const linearRing = outer?.LinearRing as ParsedNode | undefined;
    const coords = linearRing ? parseCoordinates(text(linearRing.coordinates) ?? '') : [];
    return { type: 'Polygon', coordinates: coords };
  }
  return undefined;
}

function parseExtendedData(node: ParsedNode): ExtendedData | undefined {
  if (!node) return undefined;
  const data: ExtendedData = {};
  asArray(node.Data as ParsedNode[] | ParsedNode | undefined).forEach((d: ParsedNode) => {
    const name = d['@_name'] as string | undefined;
    if (name) data[name] = text(d.value) ?? text(d);
  });
  asArray(node.SchemaData as ParsedNode[] | ParsedNode | undefined).forEach((sd: ParsedNode) => {
    const schemaUrl = sd['@_schemaUrl'] as string | undefined;
    const simpleData: Record<string, string> = {};
    asArray(sd.SimpleData as ParsedNode[] | ParsedNode | undefined).forEach((s: ParsedNode) => {
      const n = s['@_name'] as string | undefined;
      if (n) simpleData[n] = text(s) ?? (s['#text'] as string) ?? '';
    });
    if (schemaUrl) {
      if (!data._schemaData) data._schemaData = [];
      data._schemaData.push({ schemaUrl, ...simpleData });
    }
  });
  return Object.keys(data).length ? data : undefined;
}

function parsePlacemark(node: ParsedNode): Placemark | null {
  if (!node) return null;
  const geometry = parseGeometry(node);
  const pm: Placemark = {
    type: 'Placemark',
    id: node['@_id'] as string | undefined,
    name: text(node.name),
    description: text(node.description),
    visibility: node.visibility != null ? text(node.visibility) !== '0' : true,
    open: node.open != null ? text(node.open) === '1' : undefined,
    address: text(node.address),
    snippet: text(node.Snippet) ?? text(node.snippet),
    styleUrl: text(node.styleUrl),
    ExtendedData: parseExtendedData(node.ExtendedData as ParsedNode),
  };
  if (geometry) pm.geometry = geometry;
  if (node.Style) pm.Style = node.Style;
  return pm;
}

function parseFolder(node: ParsedNode): Folder | null {
  if (!node) return null;
  const features = collectFeatures(node);
  return {
    type: 'Folder',
    id: node['@_id'] as string | undefined,
    name: text(node.name),
    description: text(node.description),
    visibility: node.visibility != null ? text(node.visibility) !== '0' : true,
    open: node.open != null ? text(node.open) === '1' : undefined,
    address: text(node.address),
    styleUrl: text(node.styleUrl),
    features,
  };
}

function parseDocument(node: ParsedNode): Document | null {
  if (!node) return null;
  const features = collectFeatures(node);
  const schemas = asArray(node.Schema as ParsedNode[] | ParsedNode | undefined)
    .map(parseSchema)
    .filter((s): s is Schema => s !== null);
  return {
    type: 'Document',
    id: node['@_id'] as string | undefined,
    name: text(node.name),
    description: text(node.description),
    visibility: node.visibility != null ? text(node.visibility) !== '0' : true,
    open: node.open != null ? text(node.open) === '1' : undefined,
    address: text(node.address),
    styleUrl: text(node.styleUrl),
    schemas,
    features,
  };
}

/**
 * Collects all children that are Features (Folder, Placemark, Document, etc.).
 */
function collectFeatures(container: ParsedNode): Feature[] {
  const features: Feature[] = [];
  const add = (key: string, parser: (n: ParsedNode) => Feature | null) => {
    const items = asArray(container[key] as ParsedNode[] | ParsedNode | undefined);
    items.forEach((n) => {
      const f = parser(n);
      if (f) features.push(f);
    });
  };
  add('Folder', parseFolder);
  add('Document', parseDocument);
  add('Placemark', parsePlacemark);
  add('NetworkLink', (n) => ({ type: 'NetworkLink', ...n } as NetworkLink));
  add('GroundOverlay', (n) => ({ type: 'GroundOverlay', ...n } as GroundOverlay));
  add('ScreenOverlay', (n) => ({ type: 'ScreenOverlay', ...n } as ScreenOverlay));
  add('PhotoOverlay', (n) => ({ type: 'PhotoOverlay', ...n } as PhotoOverlay));
  return features;
}

/**
 * Parses the root <kml> content (may contain Document, Folder or Placemark directly).
 */
function parseKmlRoot(root: ParsedNode): KmlObject {
  const doc = root.Document ? parseDocument(root.Document as ParsedNode) : null;
  if (doc) return { type: 'kml', document: doc };

  const folder = root.Folder ? parseFolder(root.Folder as ParsedNode) : null;
  if (folder)
    return { type: 'kml', document: { type: 'Document', features: [folder], schemas: [] } };

  const placemark = root.Placemark ? parsePlacemark(root.Placemark as ParsedNode) : null;
  if (placemark)
    return { type: 'kml', document: { type: 'Document', features: [placemark], schemas: [] } };

  return { type: 'kml', document: { type: 'Document', features: [], schemas: [] } };
}

/**
 * Parses a KML XML string and returns a normalized object.
 */
export function parseKml(xmlString: string): KmlObject {
  const parser = new XMLParser({
    ignoreDeclaration: true,
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    trimValues: true,
    parseTagValue: false,
  });
  const raw = parser.parse(xmlString) as { kml?: ParsedNode } | null;
  if (!raw?.kml) {
    throw new Error('Invalid KML: root element <kml> not found');
  }
  return parseKmlRoot(raw.kml);
}
