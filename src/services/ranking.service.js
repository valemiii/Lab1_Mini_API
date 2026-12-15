const HttpError = require("../utils/httpError");
const rankingRepository = require("../repositories/ranking.repository");
const productRepository = require("../repositories/product.repository");

const MAX_LIMIT = 50;

const parsePositiveInteger = (value, name, defaultValue, maximum = Number.MAX_SAFE_INTEGER) => {
  if (value === undefined) return defaultValue;
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(number) || number < 1 || number > maximum) {
    const upperBound = maximum < Number.MAX_SAFE_INTEGER ? ` no mayor que ${maximum}` : "";
    throw new HttpError(400, `${name} debe ser un entero positivo${upperBound}`);
  }
  return number;
};

const getRanking = async (query) => {
  const minReviews = parsePositiveInteger(query.minReviews, "minReviews", 1);
  const limit = parsePositiveInteger(query.limit, "limit", 5, MAX_LIMIT);
  let category;
  if (query.category !== undefined) {
    if (typeof query.category !== "string") throw new HttpError(400, "category debe ser texto");
    category = query.category.trim() || undefined;
  }

  const ranking = await rankingRepository.findRanking(minReviews);
  const uuids = ranking.map((item) => item._id);
  const products = uuids.length
    ? await productRepository.findManyByUuids(uuids, category)
    : [];
  const productsByUuid = new Map(products.map((product) => [product.uuid, product]));
  const data = [];

  for (const item of ranking) {
    const product = productsByUuid.get(item._id);
    if (!product) {
      console.warn(`Se omitió del ranking el producto ${item._id}: no existe o no coincide con category en PostgreSQL.`);
      continue;
    }

    data.push({
      position: data.length + 1,
      productId: item._id,
      product: { ...product, price: String(product.price) },
      average: Number(item.average.toFixed(1)),
      total: item.total,
    });
    if (data.length === limit) break;
  }

  return { minReviews, category: category ?? null, data };
};

module.exports = { getRanking };
