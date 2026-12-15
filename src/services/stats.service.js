const HttpError = require("../utils/httpError");
const statsRepository = require("../repositories/stats.repository");
const productRepository = require("../repositories/product.repository");

const CURRENT_YEAR = new Date().getFullYear();
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

const parseProductId = (value) => {
  const id = typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, "productId debe ser un entero positivo");
  }
  return id;
};

const parseDate = (value, name, fallback) => {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || value.trim() === "") {
    throw new HttpError(400, `${name} debe ser una fecha válida`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${name} debe ser una fecha válida`);
  }
  // Cuando el cliente envía solo YYYY-MM-DD, `to` incluye todo ese día.
  if (name === "to" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
};

const parseRange = (query = {}) => {
  const from = parseDate(query.from, "from", new Date("1970-01-01T00:00:00.000Z"));
  const to = parseDate(query.to, "to", new Date("9999-12-31T23:59:59.999Z"));
  if (from > to) throw new HttpError(400, "from no puede ser posterior a to");
  return { from, to };
};

const getProduct = async (productId) => {
  const product = await productRepository.findById(productId);
  if (!product) throw new HttpError(404, "Producto no encontrado");
  return product;
};

const roundAverage = (value) =>
  value === null || value === undefined ? 0 : Math.round(value * 100) / 100;

const buildDistribution = (rows = []) => {
  const counts = new Map(rows.map((row) => [Number(row._id), row.count]));
  return [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: counts.get(rating) ?? 0,
  }));
};

const buildSummary = async (query = {}) => {
  const productId = parseProductId(query.productId);
  const { from, to } = parseRange(query);
  const product = await getProduct(productId);
  const [result = {}] = await statsRepository.aggregateSummary({
    productId,
    productUuid: product.uuid,
    from,
    to,
  });
  const general = result.general?.[0] ?? {};

  return {
    product: { ...product, price: String(product.price) },
    total: general.total ?? 0,
    average: roundAverage(general.average),
    lastReviewAt: general.lastReviewAt ?? null,
    distribution: buildDistribution(result.distribution),
    byChannel: (result.byChannel ?? []).map((row) => ({
      channel: row._id,
      count: row.count,
    })),
    topTags: (result.topTags ?? []).map((row) => ({
      tag: row._id,
      count: row.count,
    })),
  };
};

const parseYear = (value) => {
  const year = value === undefined ? CURRENT_YEAR : Number(value);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new HttpError(400, `year debe estar entre ${MIN_YEAR} y ${MAX_YEAR}`);
  }
  return year;
};

const getMonthly = async (query = {}) => {
  const year = parseYear(query.year);
  const productId = parseProductId(query.productId);
  const product = await getProduct(productId);
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1) - 1);
  const rows = await statsRepository.aggregateMonthly({
    productId,
    productUuid: product.uuid,
    from,
    to,
  });

  return {
    year,
    months: rows.map((row) => ({
      month: Number(row._id),
      total: row.total,
      average: roundAverage(row.average),
    })),
  };
};

module.exports = { buildSummary, getMonthly };
