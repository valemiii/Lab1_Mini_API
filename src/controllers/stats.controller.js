const statsService = require("../services/stats.service");

const summary = async (req, res, next) => {
  try {
    res.json(await statsService.buildSummary({ ...req.query, productId: req.params.id }));
  } catch (error) {
    next(error);
  }
};

const monthly = async (req, res, next) => {
  try {
    res.json(await statsService.getMonthly(req.query));
  } catch (error) {
    next(error);
  }
};

module.exports = { summary, monthly };
