# Plan de continuación – kml-editor

Documento para retomar el proyecto en otro momento. Estado y próximos pasos.

---

## Estado actual (completado)

### Funcionalidad
- **Parseador KML/KMZ** en Node.js con TypeScript.
- **Elementos soportados**: Schema, Folder, Placemark, LineString, Point, Polygon (básico), ExtendedData.
- **Flujo**: cargar → objeto normalizado → modificar propiedades → serializar → guardar (.kml o .kmz).

### Estructura del proyecto
```
kmlEditor/
├── src/
│   ├── types.ts      # Tipos: KmlObject, Document, Schema, Folder, Placemark, Geometry, etc.
│   ├── parser.ts     # parseKml(xmlString), parseCoordinates(str)
│   ├── serializer.ts # serialize(kmlObj), formatCoordinates(coords)
│   ├── kmz.ts        # parseKmz(buffer), saveKmz(kmlObj, path), load(filePath)
│   └── index.ts      # API pública + saveKml(kmlObj, path)
├── dist/             # Salida de `npm run build` (JS + .d.ts)
├── examples/
│   ├── usage.ts      # Ejemplo de uso (cargar, modificar, guardar)
│   ├── sample.kml    # KML de prueba
│   └── out.kml / out.kmz  # Resultado del ejemplo
├── package.json
├── tsconfig.json
└── README.md
```

### Comandos
- `npm run build`  → compila TypeScript a `dist/`
- `npm run example` → ejecuta `examples/usage.ts` con tsx

### API principal
- `parseKml(xmlString): KmlObject`
- `parseKmz(buffer): Promise<KmlObject>`
- `load(filePath): Promise<KmlObject>`
- `serialize(kmlObj): string`
- `saveKml(kmlObj, filePath): Promise<void>`
- `saveKmz(kmlObj, filePath, options?): Promise<void>`
- Tipos exportados: `KmlObject`, `Document`, `Folder`, `Placemark`, `Geometry`, `Point`, `LineString`, `Coordinate`, etc.

---

## Plan para continuar

### 1. Tests
- [ ] Añadir pruebas (p. ej. Vitest o Node `test`): parsear KML/KMZ conocido, serializar y comparar (round-trip).
- [ ] Casos: Schema, Folder anidado, Placemark con Point/LineString, ExtendedData.

### 2. Más elementos KML (opcional)
- [ ] Estilos: `Style`, `StyleMap`, `styleUrl` en serialización.
- [ ] `NetworkLink`, `GroundOverlay`, `ScreenOverlay`, `PhotoOverlay` (hoy se preservan de forma mínima).
- [ ] `LookAt` / `Camera` si se necesitan vistas por defecto.

### 3. Robustez y rendimiento
- [ ] KML muy grandes: streaming o chunks si hace falta.
- [ ] Validación básica del objeto antes de `serialize()` (documento presente, tipos correctos).
- [ ] Manejo de errores más claro (mensajes y opcionalmente códigos).

### 4. Herramientas y DX
- [ ] CLI: `kml-editor load archivo.kml [--output out.kml]` para inspección o transformación simple.
- [ ] Script de ejemplo que use archivos reales del usuario (p. ej. `Ferromapas (en Edición).kml`) sin tocar el original.

### 5. Documentación y publicación
- [ ] Actualizar README con sección TypeScript y tipos exportados.
- [ ] Decidir si publicar en npm y preparar versión (changelog, tag).

---

## Cómo retomar

1. Abrir el proyecto y revisar este `PLAN.md`.
2. Ejecutar `npm install` y `npm run build`; luego `npm run example` para comprobar que todo sigue funcionando.
3. Elegir un ítem de la lista anterior y aplicarlo (por ejemplo, empezar por tests o por un elemento KML concreto).
4. Ir actualizando este plan (marcar hechos, añadir nuevas ideas).

---

*Última actualización: estado guardado tras implementar parseador KML/KMZ en TypeScript con tipos.*
