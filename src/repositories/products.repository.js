// Repositorio de PostgreSQL para el padre de las reseñas (Product).
// Las reseñas guardan productoId = products.uuid (String UUID), por eso se busca por uuid.
const prisma = require("../db/prisma"); // cliente Prisma único del proyecto

const findById = (uuid) => prisma.product.findUnique({ where: { uuid } });

// UNA sola consulta para muchos uuid (evita N+1)
const findManyByIds = (uuids) =>
  prisma.product.findMany({ where: { uuid: { in: uuids } } });

const deleteById = (uuid) => prisma.product.delete({ where: { uuid } });

module.exports = { findById, findManyByIds, deleteById };
