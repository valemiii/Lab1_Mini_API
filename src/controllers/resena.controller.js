const service = require("../services/resena.service");

const list = async (req, res, next) => {
  try {
    res.json(await service.list(req.query));
  } catch (error) {
    next(error);
  }
};

const listMine = async (req, res, next) => {
  try {
    res.json(await service.listMine(req.user.id, req.query));
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    res.json(await service.getById(req.params.id));
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    res.status(201).json(await service.create(req.body, req.user.id));
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    res.json(await service.update(req.params.id, req.body, req.user));
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await service.remove(req.params.id, req.user);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id/resenas → producto + resumen + reseñas
const listByPadre = async (req, res, next) => {
  try {
    res.json(await service.listByPadre(req.params.id, req.query));
  } catch (error) {
    next(error);
  }
};

module.exports = { list, listMine, getById, create, update, remove, listByPadre };
