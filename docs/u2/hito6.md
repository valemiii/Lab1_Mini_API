# Hito 6 · API con PostgreSQL y MongoDB juntos

**Grupo:** G1 · APDAF SPORT

## 1. Qué va a cada base

| Dato | Base | Por qué |
|---|---|---|
| Productos (`Product` → tabla `products`) | PostgreSQL | Datos estructurados con relaciones y FK (categorías, pedidos con `order_items`, reseñas relacionales). PostgreSQL garantiza la integridad: no deja borrar un producto que está en un pedido (`ON DELETE RESTRICT`). |
| Usuarios (`User` → tabla `users`) | PostgreSQL | Credenciales, rol (`ADMIN`/`CUSTOMER`) y relación con clientes y pedidos; el JWT se emite desde aquí. |
| Reseñas (`resenas`) | MongoDB | Esquema flexible (imágenes opcionales, `respuestaEmpresa` embebida, estado), mucho volumen de escritura y la consulta típica es "reseñas de un producto, las más recientes primero" (índice `{ productoId: 1, createdAt: -1 }`). |

Referencia entre bases: cada reseña guarda `productoId` como String UUID de `products.uuid`. El usuario se obtiene de `req.user.id` (JWT), se resuelve a `users.uuid` y se persiste en `usuarioId`; nunca se toma del body.

## 2. Endpoints que usan las dos bases

| Endpoint | Lee de PostgreSQL | Lee/escribe en MongoDB | Consultas en total (con 50 documentos) |
|---|---|---|---|
| `POST /api/resenas` | `findUnique` del usuario del token (su `uuid`) y `findUnique` del producto por `uuid` (404 si no existe). | `create` de la reseña, solo después de validar ambas referencias. | 3: 2 lecturas PostgreSQL + 1 escritura MongoDB. |
| `GET /api/products/:id/resenas` (`:id` = uuid del producto) | `findUnique` del producto (404 si no existe, 400 si el uuid es inválido). | `aggregate` (`$match` + `$group`: total y promedio de `calificacion`) + `find` por `productoId` ordenado por `createdAt` descendente (usa el índice). | 3 fijas, sin importar cuántas reseñas haya. |
| `GET /api/resenas` | `findMany` de los productos de la página con `uuid in [...]` (una sola consulta). | `find` paginado + `countDocuments` con el mismo filtro. | 3 (no 52: sin N+1). |
| `DELETE /api/products/:id` (ADMIN) | `findUnique` del producto (404) + `delete`. | `deleteMany({ productoId })`. | 3. |

La lista conserva la forma `{ data, total, page, limit, pages }` y cada documento de `data` incluye `producto` (o `null` si la referencia no se encuentra). La consulta unida responde `{ producto, resumen: { total, promedio }, data }`.

Archivos: `src/services/resena.service.js` (`listByPadre`), `src/controllers/resena.controller.js` (`listByPadre`), ruta en `src/routes/product.routes.js`; borrado en `src/services/product.service.js` (`remove`). Todos usan solo `src/repositories/products.repository.js` y `src/repositories/resenas.repository.js`.

## 3. Borrado entre bases

Decisión: **las reseñas se borran después** del producto.

```js
// src/services/product.service.js
const producto = await productsRepository.findByIntId(id);
if (!producto) throw new HttpError(404, "Producto no encontrado");      // 1) validar
await productsRepository.deleteById(producto.uuid);                    // 2) PostgreSQL
await resenasRepository.deleteManyByPadre(producto.uuid);              // 3) MongoDB
```

1. Se busca el producto en PostgreSQL: si no existe → 404 (y 400 si el id no es entero).
2. Se borra en PostgreSQL. Si el producto está en un pedido, la FK `order_items_product_id_fkey` (`ON DELETE RESTRICT`) lo rechaza → Prisma `P2003` → el manejador de errores responde **409** y el flujo se detiene: MongoDB queda intacto.
3. Solo si PostgreSQL borró, se ejecuta `deleteMany({ productoId })` en MongoDB, así no quedan reseñas huérfanas.

La ruta sigue protegida con `authenticateToken` + `requireRole("ADMIN")` de la Unidad 1 y responde 204.

## 4. Sin transacción

No hay una transacción que abarque PostgreSQL y MongoDB a la vez, por eso el orden de las operaciones es la defensa:

- **POST:** primero se **lee** PostgreSQL (usuario y producto) y la única escritura (MongoDB) va al final. Si PostgreSQL falla o el producto no existe, no se escribió nada.
- **DELETE:** si PostgreSQL borra bien pero `deleteMany` de MongoDB falla (por ejemplo, MongoDB caído), quedan reseñas huérfanas con un `productoId` que ya no existe.
  - **Cómo se detecta:** el error queda en el log del servidor (respuesta 500) y con una comparación: `db.resenas.distinct("productoId")` en MongoDB contra los `uuid` de `products` en PostgreSQL; los que sobran son huérfanos. Además `GET /api/resenas` los muestra con `producto: null`.
  - **Cómo se corrige:** volver a ejecutar `deleteManyByPadre(uuid)` para cada uuid huérfano. Es idempotente: repetirlo no hace daño.
- **Por qué ese orden:** PostgreSQL es la base que puede **rechazar** (FK → 409). Si se borraran primero las reseñas y luego PostgreSQL rechazara el borrado, habríamos perdido las reseñas de un producto que sigue existiendo, y eso no se puede recuperar.

## 5. Postman

Colección `postman/G1_LabU2_Parte2.postman_collection.json`: 21 peticiones y 34 aserciones (`pm.test`). Crea su propio producto (01b, guarda `padreId` = uuid y `padreNumId` = id), dos reseñas (04 y 04b), y al final borra el producto (17) y comprueba que su reseña ya no existe (18) y que la consulta unida da 404 (19). Por eso se puede correr las veces que sea.

```
postman collection run postman/G1_LabU2_Parte2.postman_collection.json --env-var baseUrl=http://localhost:3000
```

Resultado de dos corridas seguidas (4 de diciembre de 2026):

| Corrida | requests | test-scripts | assertions | fallos |
|---|---|---|---|---|
| 1 | 21 | 21 | 34 | 0 |
| 2 | 21 | 21 | 34 | 0 |
