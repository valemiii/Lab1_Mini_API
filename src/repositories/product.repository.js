const prisma = require("../db/prisma");

// Consultas puntuales del producto que se usa como padre de las estadísticas.
// El id de las rutas de la Unidad 1 es el entero de PostgreSQL; las reseñas
// de Mongo conservan además el uuid del mismo producto.
const findById = (id) =>
  prisma.product.findUnique({ where: { id } });

const findManyByUuids = (uuids, category) =>
  prisma.product.findMany({
    where: {
      uuid: { in: uuids },
      ...(category === undefined ? {} : { category }),
    },
  });

module.exports = { findById, findManyByUuids };
