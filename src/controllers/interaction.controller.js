const service = require("../services/interaction.service");

const createReply = async (req, res, next) => {
  try {
    res.status(201).json(await service.createReply(req.params.id, req.body, req.user));
  } catch (error) {
    next(error);
  }
};

const deleteReply = async (req, res, next) => {
  try {
    await service.deleteReply(req.params.id, req.params.replyId, req.user);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

const addHelpful = async (req, res, next) => {
  try {
    res.json(await service.addHelpful(req.params.id, req.user));
  } catch (error) {
    next(error);
  }
};

const removeHelpful = async (req, res, next) => {
  try {
    res.json(await service.removeHelpful(req.params.id, req.user));
  } catch (error) {
    next(error);
  }
};

module.exports = { createReply, deleteReply, addHelpful, removeHelpful };
