// Repositorio de MongoDB: ÚNICO archivo de src/ que hace require del modelo Resena.
// Servicios, controladores y rutas usan estas funciones y nunca el modelo directamente.
const mongoose = require("mongoose");
const Resena = require("../models/resena");

// ¿El id tiene formato de ObjectId? (el servicio lo usa para responder 400)
const isValidId = (id) => mongoose.isValidObjectId(id);

// Lista paginada (hito 4)
const findPage = ({ filter, sort, skip, limit }) =>
  Resena.find(filter).sort(sort).skip(skip).limit(limit);

// Total con el MISMO filtro de findPage (hito 4)
const count = (filter) => Resena.countDocuments(filter);

const findByUsuarioIdPage = ({ usuarioId, skip, limit }) =>
  Resena.find({ usuarioId }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit);

const countByUsuarioId = (usuarioId) => Resena.countDocuments({ usuarioId });

// Uno por id (hito 4)
const findById = (id) => Resena.findById(id);

// Crear (hito 4 y 6)
const create = (data) => Resena.create(data);

// Guardar un documento ya buscado; corre las validaciones del esquema (PATCH, hito 4)
const save = (doc) => doc.save();

// Borrar uno (hito 4)
const deleteById = (id) => Resena.findByIdAndDelete(id);

// Reseñas de un producto, más recientes primero → usa el índice { productoId: 1, createdAt: -1 } (hito 6)
// productoId es el UUID (String) de products.uuid en PostgreSQL
const findByPadre = (productoId, limit = 50) =>
  Resena.find({ productoId }).sort({ createdAt: -1 }).limit(limit);

// Resumen con aggregate (hito 6): total de reseñas y promedio de calificacion del producto
const statsByPadre = (productoId) =>
  Resena.aggregate([
    { $match: { productoId } },
    { $group: { _id: "$productoId", total: { $sum: 1 }, promedio: { $avg: "$calificacion" } } },
  ]);

// Borrar todas las reseñas de un producto (borrado coherente, hito 6)
const deleteManyByPadre = (productoId) => Resena.deleteMany({ productoId });

module.exports = {
  isValidId, findPage, count, findById, create, save, deleteById,
  findByPadre, statsByPadre, deleteManyByPadre, findByUsuarioIdPage, countByUsuarioId,
};
