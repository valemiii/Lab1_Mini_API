const HttpError = require("../utils/httpError");
const repo = require("../repositories/resenas.repository");
const usersRepository = require("../repositories/users.repository");
// (Samuel agregará aquí: const padreRepository = require("../repositories/products.repository");)

const ALLOWED_SORT = ["createdAt", "calificacion"];
const MAX_LIMIT = 50;
const PATCH_FIELDS = ["calificacion", "comentario"];
const CREATE_FIELDS = ["productoId", "calificacion", "comentario", "imagenes"];
const ESTADOS = ["pendiente", "publicada", "oculta"];

const pick = (body, fields) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "El cuerpo debe ser un objeto JSON");
  }
  return Object.fromEntries(
    fields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]])
  );
};

const queryNumber = (value) =>
  typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;

const buildQuery = (query) => {
  const page = query.page === undefined ? 1 : queryNumber(query.page);
  const limit = query.limit === undefined ? 10 : queryNumber(query.limit);
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new HttpError(400, "page debe ser un entero >= 1");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new HttpError(400, `limit debe ser un entero entre 1 y ${MAX_LIMIT}`);
  }
  if (!Number.isSafeInteger((page - 1) * limit)) {
    throw new HttpError(400, "page es demasiado grande para el limit solicitado");
  }

  const sortParam = query.sort ?? "-createdAt";
  const field = typeof sortParam === "string" ? sortParam.replace(/^-/, "") : "";
  if (!ALLOWED_SORT.includes(field)) {
    throw new HttpError(400, `sort solo permite: ${ALLOWED_SORT.join(", ")}`);
  }
  const direction = sortParam.startsWith("-") ? -1 : 1;
  const sort = { [field]: direction, _id: direction };

  const filter = {};
  if (query.estado !== undefined) {
    if (!ESTADOS.includes(query.estado)) {
      throw new HttpError(400, `estado solo permite: ${ESTADOS.join(", ")}`);
    }
    filter.estado = query.estado;
  }
  const range = {};
  if (query.minCalificacion !== undefined) range.$gte = queryNumber(query.minCalificacion);
  if (query.maxCalificacion !== undefined) range.$lte = queryNumber(query.maxCalificacion);
  const bounds = Object.values(range);
  if (!bounds.every(Number.isFinite) || range.$gte > range.$lte) {
    throw new HttpError(400, "rango inválido");
  }
  if (bounds.length) filter.calificacion = range;

  return { filter, sort, page, limit };
};

const list = async (query) => {
  const { filter, sort, page, limit } = buildQuery(query);
  const [docs, total] = await Promise.all([
    repo.findPage({ filter, sort, skip: (page - 1) * limit, limit }),
    repo.count(filter),
  ]);
  // (Samuel agregará aquí la unión con PostgreSQL usando findManyByIds)
  return { data: docs, total, page, limit, pages: Math.ceil(total / limit) };
};

const getById = async (id) => {
  if (!repo.isValidId(id)) throw new HttpError(400, "id mal formado");
  const doc = await repo.findById(id);
  if (!doc) throw new HttpError(404, "No existe");
  return doc;
};

const create = async (body, userId) => {
  const data = pick(body, CREATE_FIELDS);
  if (data.imagenes === null) delete data.imagenes;
  const usuario = await usersRepository.findUuidById(userId);
  if (!usuario) throw new HttpError(401, "El usuario del token no existe");
  // (Samuel agregará aquí: validar que el padre exista en PostgreSQL → 404)
  return repo.create({ ...data, usuarioId: usuario.uuid });
};

const assertOwner = async (doc, user) => {
  if (user?.role === "ADMIN") return;
  if (!user || !Number.isInteger(user.id)) {
    throw new HttpError(401, "El usuario del token no existe");
  }
  const usuario = await usersRepository.findUuidById(user.id);
  if (!usuario) throw new HttpError(401, "El usuario del token no existe");
  if (doc.usuarioId !== usuario.uuid) {
    throw new HttpError(403, "Solo el autor o ADMIN puede modificar o borrar este documento");
  }
};
const update = async (id, body, user) => {
  const doc = await getById(id);
  await assertOwner(doc, user);
  const changes = pick(body, PATCH_FIELDS);
  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, `Solo se puede cambiar: ${PATCH_FIELDS.join(", ")}`);
  }
  Object.assign(doc, changes);
  return repo.save(doc);
};

const remove = async (id, user) => {
  const doc = await getById(id);
  await assertOwner(doc, user);
  if (!(await repo.deleteById(id))) throw new HttpError(404, "No existe");
};

module.exports = { list, getById, create, update, remove };
