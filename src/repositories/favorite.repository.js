const Favorite = require("../models/favorite");

const create = (data) => Favorite.create(data);

const findPage = ({ userId, skip, limit }) =>
  Favorite.find({ userId }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit);

const count = (userId) => Favorite.countDocuments({ userId });

const deleteByUserAndProduct = (userId, productId) =>
  Favorite.deleteOne({ userId, productId });

module.exports = { create, findPage, count, deleteByUserAndProduct };
