# Laboratorio 3 y Taller · Relaciones, autenticación y despliegue · APDAF SPORT

**Desarrollo Web Avanzado (A0R04) · ESPE · Grupo G1**

| Dato | Valor |
|---|---|
| Grupo | G1 |
| Emprendimiento | Catálogo y pedidos de uniformes escolares APDAF SPORT |
| Integrantes | 1. Samuel Dávalos · 2. Valeria Guaiguacundo · 3. Brithany López · 4. Daniel Palacios |
| NRC | 36878 |
| Repositorio | https://github.com/valemiii/Lab1_Mini_API |
| **URL pública** | **https://apdaf-lab3-api.onrender.com** |

API REST del catálogo de uniformes APDAF SPORT con Express + Prisma + PostgreSQL: autenticación JWT con bcrypt, roles USER/ADMIN, relaciones 1:1, 1:N y N:M, pedidos con transacción que consume stock, módulo de administración con consultas avanzadas y despliegue en Render + PostgreSQL de Render.

> **Despliegue:** la API y la base PostgreSQL de esta configuración están en Render (`render.yaml`). El enunciado menciona Render + Neon como alternativa a Railway; confirmar con el docente si la base PostgreSQL de Render satisface esa alternativa.

## Lab 3

### Usuarios de prueba (creados por el seed)

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | `admin@apdaf.com` | `Admin123*` |
| USER | `ana@correo.com` | `Ana12345*` |

### Endpoints

Leyenda: 🌐 público · 🔑 requiere token (cualquier rol) · 🛡️ requiere token con rol ADMIN.

| Verbo | Ruta | Acceso | Qué hace | Éxito | Errores |
|---|---|---|---|---|---|
| GET | `/` | 🌐 | Estado de la API | 200 | — |
| POST | `/api/auth/register` | 🌐 | Crea usuario + perfil Customer (1:1, escritura anidada) | 201 | 400, 409 (correo repetido) |
| POST | `/api/auth/login` | 🌐 | Devuelve el JWT `{ id, role }` | 200 | 401 (mensaje genérico) |
| GET | `/api/auth/me` | 🔑 | Perfil del usuario sin contraseña | 200 | 401, 403 |
| GET | `/api/products` | 🌐 | Lista el catálogo | 200 | — |
| GET | `/api/products/:id` | 🌐 | Consulta un producto | 200 | 400, 404 |
| POST | `/api/products` | 🛡️ | Crea producto | 201 | 400, 401, 403 |
| POST | `/api/products/lote` | 🛡️ | Crea varios productos en una transacción | 201 | 400, 401, 403 |
| PUT | `/api/products/:id` | 🛡️ | Actualiza producto | 200 | 400, 401, 403, 404 |
| DELETE | `/api/products/:id` | 🛡️ | Elimina producto | 204 | 401, 403, 404, 409 (tiene pedidos · Restrict) |
| POST | `/api/orders` | 🔑 | Crea pedido y descuenta stock en `$transaction` | 201 | 400, 401, 403, 404, 409 (stock insuficiente → ROLLBACK) |
| GET | `/api/orders` | 🔑 | Mis pedidos con `include` (ítems + producto) y `orderBy` | 200 | 401, 403 |
| PATCH | `/api/orders/:id/cancel` | 🔑 | Cancela y devuelve el stock (transacción) | 200 | 401, 403 (no es tuyo), 404, 409 (no está PENDING) |
| GET | `/api/admin/orders?status=&from=&to=&page=&limit=` | 🛡️ | Filtros + paginación + `count` → `{ page, limit, total, pages, data }` | 200 | 400, 401, 403 |
| PATCH | `/api/admin/orders/:id/status` | 🛡️ | Cambia el estado de un pedido | 200 | 400, 401, 403, 404 |
| GET | `/api/admin/reports/top-products?limit=` | 🛡️ | Productos más vendidos con `groupBy` + `_sum` | 200 | 401, 403 |

Códigos de autenticación: sin token → **401**; token inválido/expirado o rol insuficiente → **403**; correo o clave incorrectos → **401** con el mismo mensaje.

### Decisiones de `onDelete`

| Relación | onDelete | Por qué |
|---|---|---|
| User 1:1 Customer | Cascade | El perfil no existe sin su cuenta. |
| Customer 1:N Order | Restrict | Los pedidos son historial de ventas; no se borra un cliente que compró. |
| Category 1:N Product | SetNull | El producto sigue en el catálogo aunque se borre su categoría. |
| Order → OrderItem | Cascade | Las líneas pertenecen a su pedido. |
| Product → OrderItem | Restrict | No se pierde el detalle ni el precio histórico de pedidos (409 al borrar). |

Detalle completo en [`MODELO_ER.md`](MODELO_ER.md).

### Arquitectura

`routes → controllers → services`. Las rutas solo montan middlewares (`authenticateToken`, `requireRole`) y controladores; los controladores leen `req` y responden; **todas las consultas de Prisma están en `src/services/`**.

```text
src/
├── app.js / server.js
├── routes/        index, auth, product, order, admin, category, review, me
├── controllers/   auth, product, order, admin, category, review, me
├── services/      auth (bcrypt + JWT), product, order (transacciones e historial), admin (filtros y reportes), category, review, me
├── middlewares/   auth (authenticateToken, requireRole), errorHandler, logger, notFound
├── db/prisma.js
└── utils/httpError.js
prisma/            schema.prisma, migrations/, seed.js
postman/           colecciones G1_Lab3 y G1_Taller, entorno G1_Lab3_Render
evidencias/        resultados Newman local y Render, capturas
```

### Ejecución local

Se requiere Node.js 20.19 o posterior. Para la configuración de Supabase, MongoDB, Compass y el relevo de U2, consulta [`docs/u2/preparacion-entorno.md`](docs/u2/preparacion-entorno.md). Configura `.env` con tus valores locales; no subas ese archivo a GitHub.

```powershell
npm ci
Copy-Item .env.example .env     # completa Supabase, JWT y MongoDB
npm run db:generate
docker compose up -d mongodb
npm run dev                     # http://localhost:3000
```

`npm start` aplica migraciones y ejecuta el seed; revisa sus efectos en la base antes de usarlo con datos compartidos.

### Despliegue (Render)

- `render.yaml` crea el web service `apdaf-lab3-api` y la base `apdaf-lab3-db`; `DATABASE_URL` se toma de la base, `JWT_SECRET` se genera en Render (distinto al local) y `NODE_ENV=production`.
- Render redespliega automáticamente cada push a `main` (Auto-Deploy). Guía paso a paso en `RENDER.md`.
- `npm start` ejecuta `prisma migrate deploy` (migraciones automáticas), luego `node prisma/seed.js --if-empty` (siembra solo si la base está vacía, así un reinicio no borra pedidos) y levanta la API.

### Postman

Importar `postman/G1_Lab3.postman_collection.json` (Lab 3) o `postman/G1_Taller.postman_collection.json` (Lab 3 + Taller) y el entorno `postman/G1_Lab3_Render.postman_environment.json` (`baseUrl = https://apdaf-lab3-api.onrender.com`). **Run collection** en local y con el entorno Render. Evidencias en `evidencias/`.

### Distribución del trabajo del Lab 3

Esta tabla resume la distribución acordada para revisar y sustentar el laboratorio. Ajústenla si el aporte real del equipo fue distinto.

| Integrante | Aporte en el Lab 3 |
|---|---|
| Valeria Guaiguacundo | Relaciones y mapeo: `prisma/schema.prisma`, migraciones, `MODELO_ER.md`, `prisma/seed.js`. |
| Samuel Dávalos | Autenticación en capas: `auth.routes.js`, `auth.controller.js`, `auth.service.js`, `middlewares/auth.js` (`requireRole`). |
| Daniel Palacios | Pedidos con transacción: `src/services/order.service.js` (stock con `updateMany` condicional, 409/ROLLBACK, cancelación), `order.routes.js`, `order.controller.js`. |
| Brithany López | Módulo admin (`admin.service.js`: filtros, paginación, `groupBy`), `errorHandler.js`, colección y entorno de Postman, evidencias. |

### Uso de IA

- **Herramientas:** GitHub Copilot, ChatGPT y Claude.
- **Para qué:** consultar la sintaxis de relaciones y `$transaction` de Prisma, entender errores de migración (enums duplicados en el despliegue), revisar la entrega contra la rúbrica y alinear `schema.prisma` con las migraciones ya aplicadas en Render, redactar este README y `MODELO_ER.md`.
- **Taller U2 · Tarjeta A:** GitHub Copilot se utilizó para revisar la estructura existente, implementar el esquema y los endpoints de respuestas y útil, y preparar la colección Postman. Los cambios se verifican con las pruebas del proyecto y la colección.
- **Verificación documentada:** `evidencias/taller-local-run.txt` registra la colección integrada en local (77 solicitudes, 127 aserciones y 0 fallos). `evidencias/render-run.txt` registra la colección de Lab 3 contra Render (24 solicitudes, 39 aserciones y 0 fallos). La colección integrada del Taller no tiene un reporte de ejecución en Render en esta carpeta. También se revisaron las FK en el SQL de `prisma/migrations/`.

## Taller U2

Esta sección describe las cuatro tarjetas integradas y la distribución del equipo para revisarlas y sustentarlas. Render redespliega automáticamente al actualizar `main`.

Reparto del taller con MongoDB (diciembre):

| Tarjeta | Funcionalidad | Persona asignada |
|---|---|---|
| A | Respuestas y «útil» | Brithany López |
| B | Estadísticas de reseñas | Daniel Palacios |
| C | Ranking y mis reseñas | Valeria Guaiguacundo |
| D | Favoritos | Samuel Dávalos |

Reparto del taller anterior (Lab 3, PostgreSQL):

| Tarjeta | Funcionalidad | Persona asignada |
|---|---|---|
| A | Reseñas | Valeria Guaiguacundo |
| B | Categorías y búsqueda | Samuel Dávalos |
| C | Historial de estados | Brithany López |
| D | Mi cuenta e indicadores | Daniel Palacios |
| D · Turno 2 | Favoritos | Samuel Dávalos |

### Modelo Favorite (común)

| Campo | Tipo | Restricciones |
|---|---|---|
| `userId` | Number | Obligatorio |
| `productId` | Number | Obligatorio, mínimo 1 |
| `note` | String | Opcional, trim, máximo 100 caracteres |
| `createdAt` | Date | `Date.now` por defecto |

Índices: `{ userId: 1, productId: 1 }` único y `{ userId: 1, createdAt: -1 }`.

### Taller U2 · Turno 2 · Tarjeta D · Favoritos · Samuel Dávalos

| Método | Ruta | Acceso | Body / query | Respuestas |
|---|---|---|---|---|
| POST | `/api/favorites` | Autenticado | `{ productId: entero, note? }` | 201 favorito con `product` · 400 productId inválido · 401 · 404 producto · 409 duplicado |
| GET | `/api/favorites?page&limit` | Autenticado | — | 200 `{ data, total, page, limit, pages }` con `product` por favorito · 400 paginación inválida · 401 |
| DELETE | `/api/favorites/:productId` | Autenticado | — | 204 · 400 productId inválido · 401 · 404 no existe |

El `userId` siempre sale del JWT. PostgreSQL valida el producto antes de crear el documento en MongoDB; la lista resuelve todos los productos de la página con una consulta `id in (...)`. El índice único de MongoDB convierte favoritos repetidos en 409. La colección `postman/Taller_D_Samuel.postman_collection.json` crea un producto temporal y cubre el flujo solicitado.

### Taller · Tarjeta A · Reseñas · Valeria Guaiguacundo

| Método | Ruta | Rol | Body | Respuestas |
|---|---|---|---|---|
| POST | /api/products/:id/reviews | Autenticado | `{ rating: 1-5, comment? (≤300) }` | 201 reseña con autor · 400 rating fuera de 1–5 o comment > 300 · 401 sin token · 404 producto · 409 ya reseñó |
| GET | /api/products/:id/reviews | Público | — (query: `page`, `limit`) | 200 `{ productId, average, total, page, limit, pages, data }` · 404 producto |
| DELETE | /api/reviews/:id | Autor o ADMIN | — | 204 · 401 · 403 no es el autor · 404 |

**Modelo:** `Review` (1:N con `User` y con `Product`), `rating` `@db.SmallInt`, `comment` `@db.VarChar(300)`, `tags` (arreglo vacío por defecto) y `channel` (`WEB` o `MOBILE`, por defecto `WEB`). `@@unique([userId, productId])` impide que un usuario reseñe un producto más de una vez (el `P2002` se traduce a 409). `onDelete: Cascade` en ambos lados porque una reseña no tiene sentido sin su autor ni sin el producto. El promedio se calcula con `aggregate({ _avg: { rating } })` y la lista, el conteo y el promedio se leen en un `$transaction` de lecturas.
**Código:** `src/routes/review.routes.js` · `src/controllers/review.controller.js` · `src/services/review.service.js`.

### Taller · Tarjeta A · Respuestas y útil · Bri

| Método | Ruta | Acceso | Respuesta |
|---|---|---|---|
| POST | `/api/reviews/:id/replies` | Autenticado | 201 respuesta embebida · 400 texto inválido · 401 sin token · 404 reseña |
| DELETE | `/api/reviews/:id/replies/:replyId` | Autor de la respuesta o ADMIN | 204 · 403 ajena · 404 |
| PUT | `/api/reviews/:id/helpful` | Autenticado, excepto autor de la reseña | 200 `{ reviewId, helpfulCount, markedByMe }` · 403 · 404 |
| DELETE | `/api/reviews/:id/helpful` | Autenticado | 200 `{ reviewId, helpfulCount, markedByMe }` · 404 |

Estas cuatro rutas operan sobre documentos de MongoDB en `resenas` (ObjectId); el CRUD de reseñas de PostgreSQL mantiene su contrato existente. Las respuestas se embeben en cada reseña; el autor se consulta en PostgreSQL y el `userId` sale del JWT. El repositorio usa `$push` con `runValidators`, `$pull` y `$addToSet`, evitando sobrescribir arreglos leídos previamente. La colección `postman/Taller_A_Bri.postman_collection.json` contiene los 11 casos solicitados y prepara los tokens e ID desde los seeds.

### Taller · Tarjeta B · Categorías y búsqueda · Samuel Dávalos

| Método | Ruta | Rol | Body | Respuestas |
|---|---|---|---|---|
| POST | /api/categories | ADMIN | `{ name }` | 201 categoría · 400 name vacío · 401 · 403 · 409 duplicada |
| GET | /api/categories | Público | — | 200 lista con `_count` de productos |
| PUT | /api/products/:id/categories | ADMIN | `{ categoryIds: [1, 2] }` | 200 producto con sus categorías · 400 no es arreglo de enteros · 401 · 403 · 404 producto o categoría inexistente |
| GET | /api/products/search | Público | — (query: `q`, `category`, `min`, `max`, `sort`, `page`, `limit`) | 200 `{ page, limit, total, pages, data }` · 400 sort inválido |

**Modelo:** relación N:M implícita `Product.categories ↔ Category.taggedProducts` (`@relation("ProductCategories")`); Prisma usa la tabla intermedia `_ProductCategories` con `ON DELETE CASCADE` en ambas FK (borrar una categoría o un producto solo borra el vínculo). Se nombra la relación porque `Category` ya tenía la relación 1:N del Lab 3. El reemplazo usa `set`, la búsqueda combina `contains` + `mode: "insensitive"`, `categories: { some: … }`, rango `gte/lte` y orden dinámico (`price_asc`, `price_desc`, `name`). `/search` se declara antes de `/:id`.
**Código:** `src/routes/category.routes.js` · `src/controllers/category.controller.js` · `src/services/category.service.js` · `src/routes/product.routes.js`.

### Taller · Tarjeta C · Historial de estados · Brithany López

| Método | Ruta | Rol | Body | Respuestas |
|---|---|---|---|---|
| PATCH | /api/admin/orders/:id/status | ADMIN | `{ status, note? (≤200) }` | 200 pedido con historial · 400 status inválido · 401 · 403 · 404 · 409 transición no permitida o el pedido cambió mientras tanto |
| GET | /api/orders/:id/history | Dueño o ADMIN | — | 200 `{ orderId, status, history }` · 401 · 403 · 404 |

**Transiciones:** `PENDING → CONFIRMED → DELIVERED` y `PENDING | CONFIRMED → CANCELLED`.
**Modelo:** enum `OrderStatus` con `CONFIRMED`; `OrderStatusHistory` con dos relaciones 1:N (`Order` con `onDelete: Cascade`, porque el historial pertenece al pedido; `User` como `changedBy` con `onDelete: Restrict`, para no perder quién hizo cada cambio) y `@@index([orderId])`. En un `$transaction` interactivo: `updateMany` condicionado al estado actual (si `count ≠ 1` → 409 y ROLLBACK), devolución de stock si pasa a `CANCELLED` y registro en el historial; se guardan juntos o ninguno. **Reto opcional:** la cancelación que hace el propio cliente (`PATCH /api/orders/:id/cancel`) también queda en el historial.
**Código:** `src/services/admin.service.js` · `src/services/order.service.js` · `admin` y `order` routes/controllers.

### Taller · Tarjeta D · Mi cuenta e indicadores · Daniel Palacios (integrador)

| Método | Ruta | Rol | Body | Respuestas |
|---|---|---|---|---|
| GET | /api/me | Autenticado | — | 200 usuario + perfil 1:1 con `_count` de pedidos y `lastLoginAt`, sin contraseña · 401 |
| PATCH | /api/me | Autenticado | `{ name?, phone? }` | 200 · 400 name < 3, phone no numérico de 7–15 dígitos o body vacío · 401 |
| PATCH | /api/me/password | Autenticado | `{ currentPassword, newPassword }` | 204 · 400 nueva < 8 o igual a la actual · 401 contraseña actual incorrecta |
| GET | /api/admin/stats | ADMIN | — (query: `from`, `to`) | 200 `{ ordersByStatus, revenue, topCustomers }` · 400 fecha inválida · 401 · 403 |

**Modelo:** `User.lastLoginAt` (`@map("last_login_at")`), actualizado en cada login. `PATCH /api/me` usa una escritura anidada (`customer: { update: … }`) para cambiar `User` y su perfil 1:1 en una sola operación. La contraseña se valida con `bcrypt.compare` y se guarda con `bcrypt.hash`. Las estadísticas se leen en un `$transaction` de lecturas: `groupBy` por estado, `aggregate` (`_sum`, `_avg`) de los pedidos `DELIVERED` y top 3 clientes por gasto con `groupBy` + `orderBy _sum`.
**Código:** `src/routes/me.routes.js` · `src/controllers/me.controller.js` · `src/services/me.service.js` · `src/services/auth.service.js` · `src/services/admin.service.js`.

### Migraciones del taller

- `20261029000000_taller`: migración única del taller con los modelos de las cuatro tarjetas (fase 1).
- `20261029120000_taller_fk_categorias`: segunda migración del integrador (permitida por la guía cuando falta algo): agrega las FK de la tabla N:M `_ProductCategories`, que la primera no creó.

### Pruebas (Postman)

`postman/G1_Taller.postman_collection.json` contiene las carpetas del **Lab 3** y las cuatro del **Taller** (75 peticiones, cada una con `pm.test` sobre el código y al menos un campo). La colección es autosuficiente: registra un usuario, inicia sesión como ADMIN del seed, guarda `token`, `adminToken`, `reviewId`, `categoryId`, `orderId2` con `pm.collectionVariables.set` y crea un segundo usuario para los casos 403. Ejecutar con **Run collection** en orden, con `baseUrl` local o el entorno `postman/G1_Lab3_Render.postman_environment.json`.

Resultado en local (`evidencias/taller-local-run.txt`): 77 requests, 127 aserciones, 0 fallos.

### Taller U2 · Turno 4 · Tarjeta B · Estadísticas · Daniel Palacios

La tarjeta agrega estadísticas de las reseñas de un producto con un solo pipeline
MongoDB y `$facet`: resumen general, distribución por calificación, canales y
las tres etiquetas más frecuentes. También expone el resumen mensual por año.

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/products/:id/reviews/summary?from&to` | 200 con `product`, `total`, `average`, `lastReviewAt`, `distribution` (las 5 estrellas), `byChannel` y `topTags`; 400 por fechas inválidas o invertidas; 404 si el producto no existe |
| GET | `/api/reviews/stats/monthly?year&productId` | 200 con `year` y `months`; 400 por año fuera de 2000–2100 o `productId` inválido |

El id numérico se valida y consulta en PostgreSQL mediante `product.repository`; la
agregación se ejecuta en MongoDB usando el UUID del producto. La ruta mensual se
declara antes de `/reviews/:id` para que `stats/monthly` no se interprete como un
identificador. La colección autosuficiente está en
`postman/Taller_B_Daniel.postman_collection.json`.

**Uso de IA · Tarjeta B:** se utilizó ChatGPT para revisar el contrato del taller,
proponer la estructura del pipeline `$facet` y revisar las pruebas de validación;
la implementación fue adaptada y verificada contra las convenciones actuales del repo.

### Taller U2 · Tarjeta C · Ranking y mis reseñas · Valeria Guaiguacundo

| Método | Ruta | Rol | Body | Respuestas |
|---|---|---|---|---|
| GET | `/api/products/ranking` | Público | — (query: `minReviews`, `limit`, `category`) | 200 `{ minReviews, category, data }`, cada elemento con `position`, `productId`, `product`, `average` (1 decimal) y `total` · 400 si `minReviews` o `limit` no son enteros positivos (`limit` máximo 50) |
| GET | `/api/users/me/reviews` | Autenticado | — (query: `page`, `limit`) | 200 `{ data, total, page, limit, pages }` · 400 `page` o `limit` inválidos · 401 sin token |

Por defecto `minReviews` es 1 y `limit` es 5. El promedio y el total por producto
salen de MongoDB con un `$group` sobre `resenas`, ordenado por promedio, luego por
total y al final por `_id` para que el desempate sea siempre el mismo. Con esos
UUID se hace **una sola** consulta a PostgreSQL (`uuid in (...)`, y la categoría si
viene en la query), así que son dos consultas sin importar cuántos productos
haya. El servicio recorre el orden de MongoDB, se salta los productos que ya no
existen o que no son de esa categoría (los deja en un `console.warn`) y recién
ahí corta con `limit`, para no devolver menos de los pedidos.

En "mis reseñas" el usuario sale del token, nunca del body. Las reseñas vienen
de la más reciente a la más antigua, sin `replies` ni `helpfulBy`, y los
productos de la página se traen juntos en una consulta, no uno por uno.
`/ranking` está declarada antes de `/:id` en `product.routes.js`.

**Código:** `src/repositories/ranking.repository.js` · `src/repositories/product.repository.js` · `src/services/ranking.service.js` · `src/controllers/ranking.controller.js` · `src/services/resena.service.js` (`listMine`) · `src/routes/product.routes.js` · `src/routes/user.routes.js`.
**Postman:** carpeta «Taller · C · Valeria».

### Colección completa

`postman/G1_TallerU2.postman_collection.json` junta en un solo archivo la
colección del laboratorio (hitos 4 a 6) y las cuatro carpetas del taller, en ese
orden, para correrla con **Run collection** sobre `main`.
