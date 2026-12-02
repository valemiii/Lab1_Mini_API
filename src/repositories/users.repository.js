const prisma = require("../db/prisma");

const findUuidById = (id) =>
  prisma.user.findUnique({ where: { id }, select: { uuid: true } });

module.exports = { findUuidById };
