/**
 * Serializes the normalized KML object back to KML XML.
 */

import type {
  KmlObject,
  Document,
  Schema,
  Folder,
  Placemark,
  Geometry,
  Point,
  LineString,
  Polygon,
  ExtendedData,
  Coordinate,
} from './types.js';

function escapeXml(str: string | null | undefined): string {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAttrs(obj: Record<string, unknown>, allowed: string[]): Record<string, unknown> {
  const attrs: Record<string, unknown> = {};
  allowed.forEach((key) => {
    const v = obj[key];
    if (v != null && v !== '') attrs['@_' + key] = v;
  });
  return attrs;
}

function buildSchema(schema: Schema): { Schema: Record<string, unknown> } {
  return {
    Schema: {
      ...buildAttrs(schema as unknown as Record<string, unknown>, ['id', 'name']),
      SimpleField: (schema.SimpleField || []).map((f) => ({
        ...buildAttrs(f as unknown as Record<string, unknown>, ['name', 'type']),
        displayName: f.displayName != null ? escapeXml(f.displayName) : undefined,
      })),
    },
  };
}

/**
 * Formats coordinates for KML: "lon,lat,alt lon,lat,alt ..."
 */
export function formatCoordinates(coords: Coordinate[]): string {
  if (!Array.isArray(coords) || coords.length === 0) return '';
  return coords
    .map((c) => (c.length >= 3 ? `${c[0]},${c[1]},${c[2]}` : `${c[0]},${c[1]},0`))
    .join('\n      ');
}

function buildPoint(geom: Point): { Point: Record<string, unknown> } {
  const coordList: Coordinate[] =
    Array.isArray(geom.coordinates) && typeof geom.coordinates[0] === 'number'
      ? [geom.coordinates as Coordinate]
      : (geom.coordinates as unknown as Coordinate[]);
  const coords = formatCoordinates(coordList);
  const point: Record<string, unknown> = {
    coordinates: coords,
  };
  if (geom.extrude != null) point.extrude = geom.extrude ? '1' : '0';
  if (geom.altitudeMode) point.altitudeMode = geom.altitudeMode;
  return { Point: point };
}

function buildLineString(geom: LineString): { LineString: Record<string, unknown> } {
  const coords = formatCoordinates(geom.coordinates || []);
  const line: Record<string, unknown> = {
    coordinates: coords,
  };
  if (geom.extrude != null) line.extrude = geom.extrude ? '1' : '0';
  if (geom.tessellate != null) line.tessellate = geom.tessellate ? '1' : '0';
  if (geom.altitudeMode) line.altitudeMode = geom.altitudeMode;
  return { LineString: line };
}

function buildPolygon(geom: Polygon): { Polygon: Record<string, unknown> } {
  const coords = formatCoordinates(geom.coordinates || []);
  return {
    Polygon: {
      outerBoundaryIs: {
        LinearRing: { coordinates: coords },
      },
    },
  };
}

function buildGeometry(geometry: Geometry | undefined): Record<string, unknown> {
  if (!geometry) return {};
  switch (geometry.type) {
    case 'Point':
      return buildPoint(geometry);
    case 'LineString':
      return buildLineString(geometry);
    case 'Polygon':
      return buildPolygon(geometry);
    default:
      return {};
  }
}

function buildExtendedData(ext: ExtendedData | undefined): Record<string, unknown> {
  if (!ext || typeof ext !== 'object') return {};
  const data: Record<string, unknown>[] = [];
  if (ext._schemaData) {
    ext._schemaData.forEach((sd) => {
      const schemaUrl = sd.schemaUrl;
      const entries = Object.entries(sd).filter(([k]) => k !== 'schemaUrl');
      data.push({
        SchemaData: {
          '@_schemaUrl': schemaUrl,
          SimpleData: entries.map(([name, value]) => ({
            '@_name': name,
            '#text': value,
          })),
        },
      });
    });
  }
  Object.entries(ext).forEach(([k, v]) => {
    if (k.startsWith('_')) return;
    if (v != null) data.push({ Data: { '@_name': k, value: escapeXml(String(v)) } });
  });
  return data.length ? { ExtendedData: data } : {};
}

function buildPlacemark(pm: Placemark): { Placemark: Record<string, unknown> } {
  const placemark: Record<string, unknown> = {
    ...buildAttrs(pm as unknown as Record<string, unknown>, ['id']),
    ...(pm.name != null && { name: escapeXml(pm.name) }),
    ...(pm.description != null && { description: escapeXml(pm.description) }),
    ...(pm.visibility === false && { visibility: '0' }),
    ...(pm.open != null && { open: pm.open ? '1' : '0' }),
    ...(pm.address != null && { address: escapeXml(pm.address) }),
    ...(pm.snippet != null && { Snippet: escapeXml(pm.snippet) }),
    ...(pm.styleUrl != null && { styleUrl: pm.styleUrl }),
    ...buildExtendedData(pm.ExtendedData),
    ...buildGeometry(pm.geometry),
  };
  return { Placemark: placemark };
}

function buildFolder(folder: Folder): { Folder: Record<string, unknown> } {
  const children = (folder.features || []).map((f) => {
    if (f.type === 'Folder') return buildFolder(f);
    if (f.type === 'Placemark') return buildPlacemark(f);
    return null;
  }).filter(Boolean) as Record<string, unknown>[];

  const node: Record<string, unknown> = {
    ...buildAttrs(folder as unknown as Record<string, unknown>, ['id']),
    ...(folder.name != null && { name: escapeXml(folder.name) }),
    ...(folder.description != null && { description: escapeXml(folder.description) }),
    ...(folder.visibility === false && { visibility: '0' }),
    ...(folder.open != null && { open: folder.open ? '1' : '0' }),
    ...(folder.styleUrl != null && { styleUrl: folder.styleUrl }),
    ...Object.assign({}, ...children),
  };
  return { Folder: node };
}

function buildDocument(doc: Document): { Document: Record<string, unknown> } {
  const featureNodes = (doc.features || []).map((f) => {
    if (f.type === 'Folder') return buildFolder(f);
    if (f.type === 'Placemark') return buildPlacemark(f);
    return null;
  }).filter(Boolean) as Record<string, unknown>[];

  const docNode: Record<string, unknown> = {
    ...buildAttrs(doc as unknown as Record<string, unknown>, ['id']),
    ...(doc.name != null && { name: escapeXml(doc.name) }),
    ...(doc.description != null && { description: escapeXml(doc.description) }),
    ...(doc.visibility === false && { visibility: '0' }),
    ...(doc.open != null && { open: doc.open ? '1' : '0' }),
    ...(doc.styleUrl != null && { styleUrl: doc.styleUrl }),
    ...(doc.schemas?.length > 0 && {
      Schema: doc.schemas.map((s) => buildSchema(s).Schema),
    }),
    ...Object.assign({}, ...featureNodes),
  };
  return { Document: docNode };
}

/**
 * Builds XML string manually (fast-xml-parser XMLBuilder does not support multiple
 * sibling elements with the same name by default, e.g. multiple Placemarks).
 */
function buildDocumentXml(doc: Document, indent = '  '): string {
  const attr = (o: Record<string, unknown>, keys: string[]) =>
    keys.map((k) => (o[k] != null ? ` ${k}="${escapeXml(String(o[k]))}"` : '')).join('');

  const schemas = (doc.schemas || []).map((s) => {
    const fields = (s.SimpleField || [])
      .map(
        (f) =>
          `${indent}    <SimpleField name="${escapeXml(f.name)}" type="${escapeXml(f.type || 'string')}">${f.displayName != null ? `\n${indent}      <displayName>${escapeXml(f.displayName)}</displayName>` : ''}\n${indent}    </SimpleField>`
      )
      .join('\n');
    return `${indent}  <Schema${attr(s as unknown as Record<string, unknown>, ['id', 'name'])}>\n${fields}\n${indent}  </Schema>`;
  });

  const features = (doc.features || []).map((f) => buildFeatureXml(f, indent + '  '));
  const body = [...schemas, ...features].filter(Boolean).join('\n');
  const docAttrs: Record<string, unknown> = { id: doc.id };
  return `<Document${attr(docAttrs, ['id'])}>\n${doc.name != null ? `${indent}  <name>${escapeXml(doc.name)}</name>\n` : ''}${doc.description != null ? `${indent}  <description>${escapeXml(doc.description)}</description>\n` : ''}${body}\n${indent}</Document>`;
}

function buildFeatureXml(f: import('./types.js').Feature, indent: string): string {
  if (f.type === 'Folder') return buildFolderXml(f, indent);
  if (f.type === 'Placemark') return buildPlacemarkXml(f, indent);
  return '';
}

function buildFolderXml(folder: Folder, indent: string): string {
  const parts: string[] = [];
  const attr = (o: Record<string, unknown>, keys: string[]) =>
    keys.map((k) => (o[k] != null ? ` ${k}="${escapeXml(String(o[k]))}"` : '')).join('');
  parts.push(`${indent}<Folder${attr(folder as unknown as Record<string, unknown>, ['id'])}>`);
  if (folder.name != null) parts.push(`${indent}  <name>${escapeXml(folder.name)}</name>`);
  if (folder.description != null)
    parts.push(`${indent}  <description>${escapeXml(folder.description)}</description>`);
  if (folder.visibility === false) parts.push(`${indent}  <visibility>0</visibility>`);
  if (folder.open != null) parts.push(`${indent}  <open>${folder.open ? '1' : '0'}</open>`);
  (folder.features || []).forEach((f) => parts.push(buildFeatureXml(f, indent + '  ')));
  parts.push(`${indent}</Folder>`);
  return parts.join('\n');
}

function buildPlacemarkXml(pm: Placemark, indent: string): string {
  const parts: string[] = [];
  const attr = (o: Record<string, unknown>, keys: string[]) =>
    keys.map((k) => (o[k] != null ? ` ${k}="${escapeXml(String(o[k]))}"` : '')).join('');
  parts.push(`${indent}<Placemark${attr(pm as unknown as Record<string, unknown>, ['id'])}>`);
  if (pm.name != null) parts.push(`${indent}  <name>${escapeXml(pm.name)}</name>`);
  if (pm.description != null)
    parts.push(`${indent}  <description>${escapeXml(pm.description)}</description>`);
  if (pm.visibility === false) parts.push(`${indent}  <visibility>0</visibility>`);
  if (pm.styleUrl != null) parts.push(`${indent}  <styleUrl>${escapeXml(pm.styleUrl)}</styleUrl>`);
  if (pm.ExtendedData && Object.keys(pm.ExtendedData).length > 0) {
    parts.push(buildExtendedDataXml(pm.ExtendedData, indent + '  '));
  }
  if (pm.geometry) parts.push(buildGeometryXml(pm.geometry, indent + '  '));
  parts.push(`${indent}</Placemark>`);
  return parts.join('\n');
}

function buildExtendedDataXml(ext: ExtendedData, indent: string): string {
  const parts: string[] = [`${indent}<ExtendedData>`];
  if (ext._schemaData) {
    ext._schemaData.forEach((sd) => {
      const url = sd.schemaUrl;
      const entries = Object.entries(sd).filter(([k]) => k !== 'schemaUrl');
      parts.push(`${indent}  <SchemaData schemaUrl="${escapeXml(url)}">`);
      entries.forEach(([name, value]) =>
        parts.push(
          `${indent}    <SimpleData name="${escapeXml(name)}">${escapeXml(String(value))}</SimpleData>`
        )
      );
      parts.push(`${indent}  </SchemaData>`);
    });
  }
  Object.entries(ext).forEach(([k, v]) => {
    if (k.startsWith('_')) return;
    if (v != null)
      parts.push(`${indent}  <Data name="${escapeXml(k)}"><value>${escapeXml(String(v))}</value></Data>`);
  });
  parts.push(`${indent}</ExtendedData>`);
  return parts.join('\n');
}

function buildGeometryXml(geom: Geometry, indent: string): string {
  if (!geom) return '';
  if (geom.type === 'Point') {
    const c = geom.coordinates;
    const coordStr =
      Array.isArray(c) && typeof c[0] === 'number'
        ? `${c[0]},${c[1]},${(c as Coordinate)[2] ?? 0}`
        : '';
    return `${indent}<Point>\n${indent}  <coordinates>${coordStr}</coordinates>\n${indent}</Point>`;
  }
  if (geom.type === 'LineString') {
    const coords = formatCoordinates(geom.coordinates || []);
    const extrude =
      geom.extrude != null ? `\n${indent}  <extrude>${geom.extrude ? '1' : '0'}</extrude>` : '';
    const tessellate =
      geom.tessellate != null
        ? `\n${indent}  <tessellate>${geom.tessellate ? '1' : '0'}</tessellate>`
        : '';
    const alt = geom.altitudeMode
      ? `\n${indent}  <altitudeMode>${geom.altitudeMode}</altitudeMode>`
      : '';
    return `${indent}<LineString>${extrude}${tessellate}${alt}\n${indent}  <coordinates>\n      ${coords}\n${indent}  </coordinates>\n${indent}</LineString>`;
  }
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    const coords = formatCoordinates(geom.coordinates);
    return `${indent}<Polygon>\n${indent}  <outerBoundaryIs>\n${indent}    <LinearRing>\n${indent}      <coordinates>\n      ${coords}\n${indent}      </coordinates>\n${indent}    </LinearRing>\n${indent}  </outerBoundaryIs>\n${indent}</Polygon>`;
  }
  return '';
}

/**
 * Serializes the KML object to an XML string.
 */
export function serialize(kmlObj: KmlObject): string {
  const doc = kmlObj?.document;
  if (!doc) throw new Error('KML object must have a document');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
${buildDocumentXml(doc, '  ')}
</kml>`;
  return xml;
}
