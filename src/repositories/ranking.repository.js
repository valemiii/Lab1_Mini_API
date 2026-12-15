const Resena = require("../models/resena");

const findRanking = (minReviews) =>
  Resena.aggregate([
    {
      $group: {
        _id: "$productoId",
        average: { $avg: "$calificacion" },
        total: { $sum: 1 },
      },
    },
    { $match: { total: { $gte: minReviews } } },
    { $sort: { average: -1, total: -1, _id: 1 } },
  ]);

module.exports = { findRanking };
