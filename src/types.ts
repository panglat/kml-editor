/**
 * KML object model types (normalized after parsing).
 */

/** Single coordinate tuple: longitude, latitude, optional altitude */
export type Coordinate = [number, number, number?];

/** Altitude mode for geometry */
export type AltitudeMode =
  | 'clampToGround'
  | 'relativeToGround'
  | 'absolute'
  | 'clampToSeaFloor'
  | 'relativeToSeaFloor';

/** Point geometry */
export interface Point {
  type: 'Point';
  coordinates: Coordinate;
  extrude?: boolean;
  altitudeMode?: string;
}

/** LineString geometry */
export interface LineString {
  type: 'LineString';
  coordinates: Coordinate[];
  extrude?: boolean;
  tessellate?: boolean;
  altitudeMode?: string;
}

/** Polygon geometry (outer boundary only) */
export interface Polygon {
  type: 'Polygon';
  coordinates: Coordinate[];
}

/** Geometry union */
export type Geometry = Point | LineString | Polygon;

/** Schema simple field definition */
export interface SimpleField {
  name: string;
  type: string;
  displayName?: string;
}

/** Schema element (custom data type definition) */
export interface Schema {
  type: 'Schema';
  id?: string;
  name?: string;
  SimpleField: SimpleField[];
}

/** ExtendedData: key-value and/or SchemaData */
export interface SchemaDataEntry {
  schemaUrl: string;
  [key: string]: string | undefined;
}

export interface ExtendedData {
  _schemaData?: SchemaDataEntry[];
  [key: string]: string | SchemaDataEntry[] | undefined;
}

/** Base feature properties (shared by Folder, Placemark, etc.) */
export interface FeatureBase {
  id?: string;
  name?: string;
  description?: string;
  visibility?: boolean;
  open?: boolean;
  address?: string;
  snippet?: string;
  styleUrl?: string;
}

/** Placemark feature */
export interface Placemark extends FeatureBase {
  type: 'Placemark';
  geometry?: Geometry;
  ExtendedData?: ExtendedData;
  Style?: unknown;
}

/** Folder container */
export interface Folder extends FeatureBase {
  type: 'Folder';
  features: Feature[];
}

/** Document container (root of content) */
export interface Document extends FeatureBase {
  type: 'Document';
  schemas: Schema[];
  features: Feature[];
}

/** Other feature types (minimal preservation) */
export interface NetworkLink extends FeatureBase {
  type: 'NetworkLink';
  [key: string]: unknown;
}

export interface GroundOverlay extends FeatureBase {
  type: 'GroundOverlay';
  [key: string]: unknown;
}

export interface ScreenOverlay extends FeatureBase {
  type: 'ScreenOverlay';
  [key: string]: unknown;
}

export interface PhotoOverlay extends FeatureBase {
  type: 'PhotoOverlay';
  [key: string]: unknown;
}

/** Union of all feature types */
export type Feature =
  | Folder
  | Placemark
  | Document
  | NetworkLink
  | GroundOverlay
  | ScreenOverlay
  | PhotoOverlay;

/** Root KML object returned by parseKml / parseKmz */
export interface KmlObject {
  type: 'kml';
  document: Document;
}

/** Options for saveKmz */
export interface SaveKmzOptions {
  compression?: 'DEFLATE' | 'STORE';
}
