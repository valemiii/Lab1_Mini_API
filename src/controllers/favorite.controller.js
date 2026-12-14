const favoriteService = require("../services/favorite.service");

const create = async (req, res, next) => {
  try {
    res.status(201).json(await favoriteService.create(req.user.id, req.body ?? {}));
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    res.json(await favoriteService.list(req.user.id, req.query));
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await favoriteService.remove(req.user.id, req.params.productId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

module.exports = { create, list, remove };
