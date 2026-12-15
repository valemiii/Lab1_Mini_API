const prisma = require("../db/prisma");

const findManyByUuids = (uuids, category) =>
  prisma.product.findMany({
    where: {
      uuid: { in: uuids },
      ...(category === undefined ? {} : { category }),
    },
  });

module.exports = { findManyByUuids };
