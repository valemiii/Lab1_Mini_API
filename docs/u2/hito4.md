# Hito 4 · CRUD, filtros, orden, paginación e índices

**Grupo:** G1  **Emprendimiento:** APDAF SPORT (catálogo y pedidos de uniformes escolares)  **Colección (hito 3):** `resenas` (modelo `Resena`)

## 1. Endpoints

| Verbo | Ruta | Protegida | Respuestas |
|---|---|---|---|
| GET | `/api/resenas` | No | 200 · 400 |
| GET | `/api/resenas/:id` | No | 200 · 400 · 404 |
| POST | `/api/resenas` | Sí (token) | 201 · 400 · 401 · 403 |
| PATCH | `/api/resenas/:id` | Sí (token) | 200 · 400 · 401 · 403 · 404 |
| DELETE | `/api/resenas/:id` | Sí (token) | 204 · 400 · 401 · 403 · 404 |

El middleware de Unidad 1 devuelve 401 si falta el token y 403 si es inválido o expiró. El POST toma el usuario del token, busca su UUID y lo guarda como `usuarioId`.

## 2. Parámetros de la lista

| Parámetro | Ejemplo | Aplicación en MongoDB |
|---|---|---|
| `estado` | `?estado=publicada` | `{ estado: "publicada" }`. Admite `pendiente`, `publicada` y `oculta`. |
| `minCalificacion`, `maxCalificacion` | `?minCalificacion=3&maxCalificacion=5` | `{ calificacion: { $gte: 3, $lte: 5 } }`. Cada límite se puede enviar por separado. |
| `sort` | `?sort=-calificacion` | Admite `createdAt` y `calificacion`. El prefijo `-` indica orden descendente. Por defecto se usa `-createdAt`. El servicio desempata por `_id`. |
| `page`, `limit` | `?page=2&limit=10` | `skip((page - 1) * limit).limit(limit)`. Por defecto se usa página 1 y 10 resultados. El límite máximo es 50. |

La respuesta incluye `data`, `total`, `page`, `limit` y `pages`. El repositorio calcula `total` con `countDocuments` y el mismo filtro de la consulta paginada.

El PATCH solo acepta cambios en `calificacion` y `comentario`. El servicio busca el documento y llama a `save()` para ejecutar las validaciones del esquema y el hook `pre("validate")`.

## 3. Índice

Consulta más frecuente del workload (hito 2): **"Visitante consulta las reseñas de un producto, las más recientes primero"** (100–300/día).

```js
// models/resena.js
// Primero el campo de igualdad (productoId) y luego el de orden (createdAt descendente).
resenaSchema.index({ productoId: 1, createdAt: -1 });
```

Índices de la colección (`db.resenas.getIndexes()`):

```
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  { v: 2, key: { productoId: 1, createdAt: -1 }, name: 'productoId_1_createdAt_-1' }
]
```

## 4. explain

Datos: 45 reseñas de `npm run seed:u2` repartidas entre 3 productos (15 cada uno). `productoId` es el UUID (`products.uuid`) de "Camisa polo APDAF".

```
db.resenas.find({ productoId: "a0361822-7f25-4871-8872-aaa74a716ac5" }).sort({ createdAt: -1 }).explain("executionStats")
```

`winningPlan`:

```
{
  stage: 'FETCH',
  nss: 'apdaf_sport.resenas',
  inputStage: {
    stage: 'IXSCAN',
    keyPattern: { productoId: 1, createdAt: -1 },
    indexName: 'productoId_1_createdAt_-1',
    isMultiKey: false,
    direction: 'forward',
    indexBounds: {
      productoId: [ '["a0361822-7f25-4871-8872-aaa74a716ac5", "a0361822-7f25-4871-8872-aaa74a716ac5"]' ],
      createdAt: [ '[MaxKey, MinKey]' ]
    }
  }
}
```

`executionStats`: `nReturned: 15`, `totalKeysExamined: 15`, `totalDocsExamined: 15`, `executionTimeMillis: 11`.

- Etapa ganadora: **`IXSCAN`** (dentro de `FETCH`; no hay etapa `SORT` porque el índice ya entrega el orden por `createdAt` descendente)
- `totalDocsExamined`: **15**  ·  `nReturned`: **15**
