const prisma = require("../db/prisma");

const findUuidById = (id) =>
  prisma.user.findUnique({ where: { id }, select: { uuid: true } });

const findNameById = (id) =>
  prisma.user.findUnique({ where: { id }, select: { name: true } });

module.exports = { findUuidById, findNameById };
