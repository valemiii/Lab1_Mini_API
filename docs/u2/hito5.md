# Hito 5 · Capas con repositorio

**Grupo:** G1 · APDAF SPORT

## 1. Capas del recurso reseñas

| Capa | Archivo | Qué hace | Qué no hace |
|---|---|---|---|
| Presentación | src/routes/resenas.routes.js y src/controllers/resena.controller.js | Define las rutas y el middleware de autenticación. El controlador lee req.query, req.params, req.body y req.user, llama al servicio y envía la respuesta HTTP. | No valida reglas de negocio ni conoce Mongoose o Prisma. |
| Negocio | src/services/resena.service.js | Valida paginación, filtros, orden e IDs; aplica listas permitidas, permisos 403, 404; resuelve la referencia Product y arma la lista unida. | No usa req/res y no importa modelos ni clientes de base de datos. |
| Persistencia | src/repositories/resenas.repository.js, src/repositories/products.repository.js y src/repositories/users.repository.js | El repositorio de reseñas encapsula las consultas Mongoose; los repositorios de products y users encapsulan las consultas Prisma. | No decide reglas HTTP ni permisos 403. |
| Datos | src/models/resena.js y MongoDB; modelos Prisma Product y User en PostgreSQL | Mongoose define esquema, validaciones, virtual, middleware, timestamps e índice; Prisma representa productos y usuarios relacionales. | Los modelos no conocen HTTP. |

El controlador se mantiene como adaptador HTTP. La lógica de propietario y validación de referencias queda en el servicio. Las llamadas a Mongoose y Prisma están detrás de sus respectivos repositorios.

## 2. Funciones del repositorio MongoDB

| Función | Llamada a Mongoose | La usa el servicio en |
|---|---|---|
| isValidId | mongoose.isValidObjectId(id) | getById, update y remove mediante getById |
| findPage | Resena.find(filter).sort(sort).skip(skip).limit(limit) | list |
| count | Resena.countDocuments(filter) | list |
| findById | Resena.findById(id) | getById; por tanto también update y remove |
| create | Resena.create(data) | create |
| save | doc.save() | update |
| deleteById | Resena.findByIdAndDelete(id) | remove |
| findByPadre | Resena.find({ productoId }).sort({ createdAt: -1 }).limit(limit) | Endpoint de reseñas de un producto, a cargo de Daniel |
| statsByPadre | Resena.aggregate([...]) | Resumen del endpoint por producto, a cargo de Daniel |
| deleteManyByPadre | Resena.deleteMany({ productoId }) | Limpieza al borrar un producto, a cargo de Daniel |

Los repositorios PostgreSQL complementarios son products.repository.js, con findById(uuid), findManyByIds(uuids) y deleteById(uuid), y users.repository.js, con findUuidById(id). El servicio usa findUuidById para convertir el id del JWT a users.uuid y verificar al autor; usa products.findById para validar el producto al crear y products.findManyByIds para enriquecer la página completa en una consulta.

## 3. Ventaja de mantenimiento con este código

Si el almacenamiento de las reseñas pasara de MongoDB a PostgreSQL, cambiarían src/repositories/resenas.repository.js y el modelo de datos correspondiente (por ejemplo, un modelo Prisma). El servicio podría conservar sus llamadas findPage, count, findById, create, save y deleteById; el controlador y la ruta seguirían llamando al mismo servicio.

Por ejemplo, findPage actualmente construye una consulta Mongoose con filtro, sort, skip y limit. Una implementación PostgreSQL podría traducir esos argumentos a findMany con where, orderBy, skip y take. La selección de filtros, la lista blanca y la autorización permanecerían en resena.service.js, sin acoplarse a la base.

## 4. Regla de propiedad

El usuario autenticado llega al servicio desde el middleware de Unidad 1 como req.user, con id entero y role. Como cada reseña guarda usuarioId como UUID, el servicio consulta usersRepository.findUuidById(user.id) para comparar el autor. ADMIN puede editar o borrar cualquier reseña; otro usuario recibe 403. El userId nunca se toma del cuerpo de la petición.
