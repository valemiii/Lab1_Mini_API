const rankingService = require("../services/ranking.service");

const get = async (req, res, next) => {
  try {
    res.json(await rankingService.getRanking(req.query));
  } catch (error) {
    next(error);
  }
};

module.exports = { get };
