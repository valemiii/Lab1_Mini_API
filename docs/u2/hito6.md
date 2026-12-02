# Hito 6 · API con PostgreSQL y MongoDB juntos

**Grupo:** G1 · APDAF SPORT

## 1. Qué va a cada base

| Dato | Base | Por qué |
|---|---|---|
| Productos y usuarios | PostgreSQL | Son entidades relacionales administradas por Prisma; los productos usan `products.uuid`. |
| Reseñas y sus campos propios | MongoDB | La colección `resenas` guarda el documento de reseña y su referencia externa `productoId`. |

Referencia entre bases: cada reseña guarda `productoId` como String UUID de `products.uuid`. El usuario se obtiene de `req.user.id`, se resuelve a `users.uuid` y se persiste en `usuarioId`.

## 2. Endpoints que usan las dos bases

| Endpoint | Lee de PostgreSQL | Lee/escribe en MongoDB | Consultas en total (con 50 documentos) |
|---|---|---|---|
| `POST /api/resenas` | Comprueba que existe el producto por UUID; también resuelve el UUID del usuario autenticado. Si no existe responde 404 con `productoId no existe en PostgreSQL`. | Crea la reseña solo después de validar ambas referencias. | 2 lecturas PostgreSQL y 1 creación MongoDB. |
| `GET /api/products/:id/resenas` | A cargo de Daniel. | A cargo de Daniel. | A cargo de Daniel. |
| `GET /api/resenas` | Obtiene los productos de la página con `findManyByIds` en una consulta `in`. | Ejecuta la consulta paginada y el conteo. | 3 operaciones cuando hay resultados: find + count + un findMany PostgreSQL; no 52 consultas. |

La lista conserva la forma `{ data, total, page, limit, pages }` y cada documento de `data` incluye `producto` (o `null` si la referencia no se encuentra).

## 3. Borrado entre bases

Pendiente de completar por Daniel junto con el borrado del producto y las reglas de integridad acordadas.

## 4. Sin transacción

Pendiente de completar por Daniel junto con la integración restante del Hito 6.
