const HttpError = require("../utils/httpError");
const favoriteRepository = require("../repositories/favorite.repository");
const productsRepository = require("../repositories/products.repository");

const MAX_LIMIT = 50;

const positiveInteger = (value, field) => {
  const number = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : Number.NaN;
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new HttpError(400, `${field} debe ser un entero positivo`);
  }
  return number;
};

const serializeProduct = (product) => ({ ...product, price: String(product.price) });

const create = async (userId, body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "El cuerpo debe ser un objeto JSON");
  }
  if (!Number.isSafeInteger(body.productId) || body.productId < 1) {
    throw new HttpError(400, "productId debe ser un entero positivo");
  }
  const productId = body.productId;
  if (body.note !== undefined && typeof body.note !== "string") {
    throw new HttpError(400, "note debe ser texto");
  }

  // Validar el producto en PostgreSQL antes de escribir en MongoDB.
  const product = await productsRepository.findByIntId(productId);
  if (!product) throw new HttpError(404, "Producto no encontrado");

  // El userId siempre procede del JWT; los campos adicionales del body se ignoran.
  const favorite = await favoriteRepository.create({
    userId,
    productId,
    ...(body.note !== undefined ? { note: body.note } : {}),
  });
  return { ...favorite.toObject({ virtuals: true }), product: serializeProduct(product) };
};

const list = async (userId, query = {}) => {
  const page = query.page === undefined ? 1 : positiveInteger(query.page, "page");
  const limit = query.limit === undefined ? 10 : positiveInteger(query.limit, "limit");
  if (limit > MAX_LIMIT) throw new HttpError(400, `limit debe ser como máximo ${MAX_LIMIT}`);
  if (!Number.isSafeInteger((page - 1) * limit)) throw new HttpError(400, "page es demasiado grande");

  const [docs, total] = await Promise.all([
    favoriteRepository.findPage({ userId, skip: (page - 1) * limit, limit }),
    favoriteRepository.count(userId),
  ]);

  // Una sola consulta Prisma para todos los ids distintos de esta página.
  const ids = [...new Set(docs.map((favorite) => favorite.productId))];
  const products = ids.length ? await productsRepository.findManyByIntIds(ids) : [];
  const productById = new Map(products.map((product) => [product.id, product]));
  const data = docs.map((favorite) => ({
    ...favorite.toObject({ virtuals: true }),
    product: productById.has(favorite.productId)
      ? serializeProduct(productById.get(favorite.productId))
      : null,
  }));

  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};

const remove = async (userId, productIdParam) => {
  const productId = positiveInteger(productIdParam, "productId");
  const result = await favoriteRepository.deleteByUserAndProduct(userId, productId);
  if (result.deletedCount === 0) throw new HttpError(404, "Favorito no encontrado");
};

module.exports = { create, list, remove };
