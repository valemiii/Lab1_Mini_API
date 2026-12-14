// Repositorio de PostgreSQL para el padre de las reseñas (Product).
// Las reseñas guardan productoId = products.uuid (String UUID), por eso se busca por uuid.
const prisma = require("../db/prisma"); // cliente Prisma único del proyecto

const findById = (uuid) => prisma.product.findUnique({ where: { uuid } });

// Por id entero (las rutas de la Unidad 1, como DELETE /api/products/:id, usan el id numérico)
const findByIntId = (id) => prisma.product.findUnique({ where: { id } });

// UNA consulta por lote para favoritos (no usar findManyByIds, que recibe UUID de reseñas).
const findManyByIntIds = (ids) => prisma.product.findMany({ where: { id: { in: ids } } });

// UNA sola consulta para muchos uuid (evita N+1)
const findManyByIds = (uuids) =>
  prisma.product.findMany({ where: { uuid: { in: uuids } } });

const deleteById = (uuid) => prisma.product.delete({ where: { uuid } });

module.exports = { findById, findByIntId, findManyByIds, findManyByIntIds, deleteById };
