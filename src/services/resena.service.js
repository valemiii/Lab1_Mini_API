const HttpError = require("../utils/httpError");
const repo = require("../repositories/resenas.repository");
const usersRepository = require("../repositories/users.repository");
const productsRepository = require("../repositories/products.repository");
const productRepository = require("../repositories/product.repository");

const ALLOWED_SORT = ["createdAt", "calificacion"];
const MAX_LIMIT = 50;
const PATCH_FIELDS = ["calificacion", "comentario"];
const CREATE_FIELDS = ["productoId", "calificacion", "comentario", "imagenes", "tags", "channel"];
const ESTADOS = ["pendiente", "publicada", "oculta"];
const PRODUCT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
  // Una consulta PostgreSQL para los UUID únicos de la página (evita N+1).
  const ids = [...new Set(docs.map((doc) => doc.productoId))];
  const productos = ids.length ? await productsRepository.findManyByIds(ids) : [];
  const porUuid = new Map(productos.map((producto) => [producto.uuid, producto]));
  const data = docs.map((doc) => ({
    ...doc.toObject({ virtuals: true }),
    producto: porUuid.get(doc.productoId) ?? null,
  }));
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};

const listMine = async (userId, query = {}) => {
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new HttpError(401, "Usuario no autenticado");
  }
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

  const user = await usersRepository.findUuidById(userId);
  if (!user) throw new HttpError(401, "El usuario del token no existe");

  const [docs, total] = await Promise.all([
    repo.findByUsuarioIdPage({
      usuarioId: user.uuid,
      skip: (page - 1) * limit,
      limit,
    }),
    repo.countByUsuarioId(user.uuid),
  ]);
  const productUuids = [...new Set(docs.map((doc) => doc.productoId))];
  const products = productUuids.length
    ? await productRepository.findManyByUuids(productUuids)
    : [];
  const productsByUuid = new Map(products.map((product) => [product.uuid, product]));
  const data = docs.map((doc) => {
    const review = doc.toObject({ virtuals: true });
    delete review.replies;
    delete review.helpfulBy;
    const product = productsByUuid.get(doc.productoId);
    return {
      ...review,
      producto: product ? { ...product, price: String(product.price) } : null,
    };
  });

  return { data, total, page, limit, pages: Math.ceil(total / limit) };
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
  const productoId = data.productoId;
  if (typeof productoId !== "string" || !PRODUCT_UUID_RE.test(productoId)) {
    throw new HttpError(400, "productoId debe ser un UUID válido");
  }
  const producto = await productsRepository.findById(productoId);
  if (!producto) throw new HttpError(404, "productoId no existe en PostgreSQL");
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

// Producto (PostgreSQL) + resumen aggregate (MongoDB) + reseñas (MongoDB) = 3 consultas fijas
// :id es el uuid del producto (products.uuid), el mismo valor que guardan las reseñas en productoId
const listByPadre = async (padreIdParam, query) => {
  const productoId = padreIdParam;
  if (typeof productoId !== "string" || !PRODUCT_UUID_RE.test(productoId)) {
    throw new HttpError(400, "id inválido: debe ser el UUID del producto");
  }

  const producto = await productsRepository.findById(productoId);       // 1) PostgreSQL
  if (!producto) throw new HttpError(404, "Producto no existe");

  const limit = query.limit === undefined ? 10 : queryNumber(query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) throw new HttpError(400, "limit inválido");

  const [stats, docs] = await Promise.all([
    repo.statsByPadre(productoId),                                       // 2) aggregate
    repo.findByPadre(productoId, limit),                                 // 3) find (usa el índice)
  ]);
  const resumen = stats[0]
    ? {
        total: stats[0].total,
        promedio: stats[0].promedio === null ? null : Math.round(stats[0].promedio * 100) / 100,
      }
    : { total: 0, promedio: null };

  return { producto: { ...producto, price: String(producto.price) }, resumen, data: docs };
};

module.exports = { list, listMine, getById, create, update, remove, listByPadre };
