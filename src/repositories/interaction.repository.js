const mongoose = require("mongoose");
const Resena = require("../models/resena");

const isValidId = (id) => mongoose.isValidObjectId(id);

const findById = (id) => Resena.findById(id);

const pushReply = async (id, reply) => {
  const replyId = new mongoose.Types.ObjectId();
  const updated = await Resena.findByIdAndUpdate(
    id,
    { $push: { replies: { ...reply, _id: replyId } } },
    { new: true, runValidators: true }
  );
  return updated ? updated.replies.id(replyId) : null;
};

const pullReply = (id, replyId) =>
  Resena.findOneAndUpdate(
    { _id: id, "replies._id": replyId },
    { $pull: { replies: { _id: replyId } } },
    { new: true, runValidators: true }
  );

const addHelpful = (id, userId) =>
  Resena.findByIdAndUpdate(
    id,
    { $addToSet: { helpfulBy: userId } },
    { new: true, runValidators: true }
  );

const pullHelpful = (id, userId) =>
  Resena.findByIdAndUpdate(
    id,
    { $pull: { helpfulBy: userId } },
    { new: true, runValidators: true }
  );

module.exports = { isValidId, findById, pushReply, pullReply, addHelpful, pullHelpful };
