# kml-editor

Parseador de archivos **KML** y **KMZ** para Node.js. Permite leer, modificar y volver a guardar documentos KML con soporte para **Schema**, **Folder**, **Placemark** y **LineString** (entre otros).

## Instalación

El proyecto usa **pnpm** (`packageManager` en `package.json`).

```bash
pnpm install
```

## Uso

### Cargar KML o KMZ

```js
import { parseKml, parseKmz, load } from 'kml-editor';

// Desde string XML
const kml = parseKml(xmlString);

// Desde buffer KMZ (archivo .kmz)
const kml = await parseKmz(buffer);

// Desde ruta de archivo (.kml o .kmz)
const kml = await load('./ruta/archivo.kml');
const kml = await load('./ruta/archivo.kmz');
```

### Estructura del objeto devuelto

El objeto tiene la forma:

```js
{
  type: 'kml',
  document: {
    type: 'Document',
    id: '...',
    name: '...',
    description: '...',
    visibility: true,
    open: false,
    schemas: [
      {
        type: 'Schema',
        id: 'TrailHeadTypeId',
        name: 'TrailHeadType',
        SimpleField: [
          { name: 'TrailHeadName', type: 'string', displayName: '...' },
          { name: 'TrailLength', type: 'double', displayName: '...' }
        ]
      }
    ],
    features: [
      {
        type: 'Folder',
        name: 'Carpeta',
        features: [
          {
            type: 'Placemark',
            name: 'Mi punto',
            description: '...',
            geometry: {
              type: 'Point',
              coordinates: [lon, lat, alt]  // [number, number, number]
            }
          }
        ]
      },
      {
        type: 'Placemark',
        name: 'Ruta',
        geometry: {
          type: 'LineString',
          coordinates: [[lon, lat, alt], [lon, lat, alt], ...],
          tessellate: true,
          extrude: false
        }
      }
    ]
  }
}
```

### Modificar propiedades

Puedes cambiar cualquier propiedad del objeto y luego volver a serializar:

```js
kml.document.name = 'Mi mapa';
kml.document.features.push({
  type: 'Placemark',
  name: 'Nuevo punto',
  geometry: {
    type: 'Point',
    coordinates: [-99.15, 19.42, 0]
  }
});

// Añadir punto a un LineString
const placemark = kml.document.features.find(
  f => f.type === 'Placemark' && f.geometry?.type === 'LineString'
);
placemark.geometry.coordinates.push([-99.14, 19.43, 0]);
```

### Serializar y guardar

```js
import { serialize, saveKml, saveKmz } from 'kml-editor';

// Obtener XML
const xml = serialize(kml);

// Guardar en disco
await saveKml(kml, './salida.kml');
await saveKmz(kml, './salida.kmz');
```

## API

| Función        | Descripción |
|----------------|-------------|
| `parseKml(xmlString)` | Parsea una cadena XML KML y devuelve el objeto normalizado. |
| `parseKmz(buffer)`    | Parsea un buffer de archivo KMZ (Promise). |
| `load(filePath)`      | Carga y parsea un archivo .kml o .kmz desde ruta (Promise). |
| `serialize(kmlObj)`   | Convierte el objeto KML a cadena XML. |
| `saveKml(kmlObj, filePath)` | Escribe el KML en un archivo .kml (Promise). |
| `saveKmz(kmlObj, filePath)` | Escribe el KML en un archivo .kmz (Promise). |
| `parseCoordinates(str)`     | Utilidad: parsea cadena de coordenadas KML a array. |
| `formatCoordinates(coords)`  | Utilidad: formatea array de coordenadas a cadena KML. |

## Elementos soportados

- **Schema**: definición de tipos con `SimpleField` (nombre, tipo, displayName).
- **Folder**: contenedor con `name`, `description`, `features` (Folder o Placemark).
- **Placemark**: nombre, descripción, `geometry` (Point, LineString, Polygon básico).
- **LineString**: `coordinates` (array de [lon, lat, alt]), `tessellate`, `extrude`, `altitudeMode`.
- **Point**: `coordinates` [lon, lat, alt].
- **ExtendedData**: Data y SchemaData con SimpleData.

## Ejemplo completo

```bash
pnpm example
```

Corre `examples/usage.js`, que carga `examples/sample.kml`, modifica nombre, descripción, añade un punto al LineString y un nuevo Placemark, y guarda `examples/out.kml` y `examples/out.kmz`.

## Licencia

MIT
