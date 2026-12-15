// Las estadísticas viven en MongoDB. Este repositorio es el único lugar de
// la tarjeta B que conoce el modelo de reseñas.
const Resena = require("../models/resena");

const dateRange = (from, to) => ({ $gte: from, $lte: to });

// La tarjeta usa productId/rating/channel/tags en su contrato de agregación.
// El proyecto ya tenía documentos de U2 con productoId/calificacion; se
// aceptan ambos nombres para no romper las reseñas que ya existen.
const matchFor = ({ productId, productUuid, from, to }) => {
  const clauses = [
    { productId, createdAt: dateRange(from, to) },
    { productId, fechaCreacion: dateRange(from, to) },
  ];

  if (productUuid) {
    clauses.push(
      { productoId: productUuid, createdAt: dateRange(from, to) },
      { productoId: productUuid, fechaCreacion: dateRange(from, to) },
    );
  }

  return { $match: { $or: clauses } };
};

const normalizeFields = {
  $set: {
    statsRating: { $ifNull: ["$rating", "$calificacion"] },
    statsChannel: { $ifNull: ["$channel", "WEB"] },
    statsTags: { $ifNull: ["$tags", []] },
    statsCreatedAt: { $ifNull: ["$createdAt", "$fechaCreacion"] },
  },
};

const aggregateSummary = ({ productId, productUuid, from, to }) =>
  Resena.aggregate([
    matchFor({ productId, productUuid, from, to }),
    normalizeFields,
    {
      $facet: {
        general: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              average: { $avg: "$statsRating" },
              lastReviewAt: { $max: "$statsCreatedAt" },
            },
          },
        ],
        distribution: [
          { $group: { _id: "$statsRating", count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        byChannel: [
          { $group: { _id: "$statsChannel", count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        topTags: [
          { $unwind: "$statsTags" },
          { $group: { _id: "$statsTags", count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: 3 },
        ],
      },
    },
  ]);

const aggregateMonthly = ({ productId, productUuid, from, to }) =>
  Resena.aggregate([
    matchFor({ productId, productUuid, from, to }),
    normalizeFields,
    {
      $group: {
        _id: { $month: "$statsCreatedAt" },
        total: { $sum: 1 },
        average: { $avg: "$statsRating" },
      },
    },
    { $sort: { "_id": 1 } },
  ]);

module.exports = { aggregateSummary, aggregateMonthly };
