# Acuerdos U2 · Parte 2

| Qué | Valor |
|---|---|
| Emprendimiento | APDAF SPORT — catálogo y pedidos de uniformes escolares (Grupo G1) |
| Colección MongoDB (hito 3) | reseñas de productos (`resenas`) |
| Modelo Mongoose / archivo | `Resena` en `src/models/resena.js` (archivo del hito 3, se conserva su nombre) |
| Ruta del recurso | `/api/resenas` (`resenas`) |
| Tabla PostgreSQL relacionada (padre) | `products` (modelo Prisma `Product`, se usa `prisma.product`) |
| Ruta del padre | `/api/products` (`products`) |
| Campo que referencia a PostgreSQL | `productoId` (`<padreId>`), tipo **String UUID** → `products.uuid` (se conserva el del hito 3; NO es Number) |
| Campo del usuario dueño | `usuarioId` (String UUID → `users.uuid`). Sale de `req.user.id`: el servicio busca el usuario por `id` y guarda su `uuid` |
| Filtro por IGUALDAD en la lista | `?estado=valor` → `{ estado: valor }` (`pendiente`, `publicada`, `oculta`) |
| Filtro por RANGO en la lista | `?minCalificacion=&maxCalificacion=` → `{ calificacion: { $gte, $lte } }` |
| Campos permitidos en `sort` | `createdAt`, `calificacion` (con `-` delante = descendente). Por defecto: `-createdAt` |
| `limit` | por defecto 10, máximo 50 |
| Campos que se pueden crear (POST) | `productoId`, `calificacion`, `comentario`, `imagenes` (`usuarioId` sale del token, nunca del body) |
| Lista blanca del PATCH | `calificacion`, `comentario` (NUNCA `usuarioId` ni `productoId`) |
| Consulta más frecuente (hito 2) | "Visitante consulta las reseñas de un producto, las más recientes primero" (100–300/día) |
| Índice compuesto | `{ productoId: 1, createdAt: -1 }` |
| Resumen del aggregate (hito 6) | `total` (conteo) y `promedio` de `calificacion` |
| Borrado del padre | se borra el padre en PostgreSQL y DESPUÉS sus documentos en MongoDB (409 si PostgreSQL lo rechaza por FK) |
| Usuario de prueba para Postman | email `admin@apdaf.com`, password `Admin123*`, rol ADMIN (existe en `prisma/seed.js`) |

## Notas para el equipo

- **Errores:** ya existían de la Unidad 1 → `src/utils/httpError.js` (`throw new HttpError(404, "...")`) y `src/middlewares/errorHandler.js` (montado al final de `src/app.js`). Se agregó solo `CastError` → 400.
- **Repositorios:**
  - MongoDB: `src/repositories/resenas.repository.js` → `isValidId, findPage, count, findById, create, save, deleteById, findByPadre, statsByPadre, deleteManyByPadre`.
  - PostgreSQL: `src/repositories/products.repository.js` → `findById, findManyByIds, deleteById` (y `findByIntId(id)` para `DELETE /api/products/:id`, que usa el id entero de la Unidad 1).
- **Ids:** como `productoId` es UUID, los repositorios trabajan con **UUID** y no con el `id` entero:
  - `findById(uuid)`, `findManyByIds(uuids)` y `deleteById(uuid)` del repositorio de productos buscan por `products.uuid`.
  - `findByPadre(productoId)` / `statsByPadre(productoId)` / `deleteManyByPadre(productoId)` reciben el UUID del producto (String).
  - Para `GET /api/products/:id/resenas`, `:id` es el **uuid** del producto.
- **Fechas:** el modelo tiene `timestamps: true` (`createdAt`, `updatedAt`). `fechaCreacion` del hito 3 se conserva.
- **Datos de prueba:** `npm run db:seed` (PostgreSQL) y después `npm run seed:u2` (MongoDB). Los UUID de productos cambian con cada `db:seed`; por eso `seed:u2` los lee de PostgreSQL al correr.
