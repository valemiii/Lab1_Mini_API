const HttpError = require("../utils/httpError");
const interactionRepository = require("../repositories/interaction.repository");
const usersRepository = require("../repositories/users.repository");

const getReview = async (id) => {
  if (!interactionRepository.isValidId(id)) {
    throw new HttpError(400, "id mal formado");
  }
  const review = await interactionRepository.findById(id);
  if (!review) throw new HttpError(404, "Reseña no encontrada");
  return review;
};

const getUserId = (user) => {
  if (!Number.isInteger(user?.id)) throw new HttpError(401, "Usuario no autenticado");
  return user.id;
};

const createReply = async (id, body, user) => {
  await getReview(id);
  if (
    typeof body?.text !== "string" ||
    body.text.trim().length < 3 ||
    body.text.trim().length > 300
  ) {
    throw new HttpError(400, "text debe tener entre 3 y 300 caracteres");
  }
  const userId = getUserId(user);
  const account = await usersRepository.findNameById(userId);
  if (!account) throw new HttpError(401, "El usuario del token no existe");

  const reply = await interactionRepository.pushReply(id, {
    userId,
    author: account.name,
    text: body?.text,
  });
  if (!reply) throw new HttpError(404, "Reseña no encontrada");
  return reply;
};

const deleteReply = async (id, replyId, user) => {
  const review = await getReview(id);
  if (!interactionRepository.isValidId(replyId)) {
    throw new HttpError(404, "Respuesta no encontrada");
  }
  const reply = review.replies.id(replyId);
  if (!reply) throw new HttpError(404, "Respuesta no encontrada");

  const userId = getUserId(user);
  if (user?.role !== "ADMIN" && reply.userId !== userId) {
    throw new HttpError(403, "Solo el autor o ADMIN puede borrar esta respuesta");
  }
  const updated = await interactionRepository.pullReply(id, replyId);
  if (!updated) throw new HttpError(404, "Respuesta no encontrada");
};

const responseForHelpful = (review, userId) => ({
  reviewId: String(review._id),
  helpfulCount: review.helpfulBy.length,
  markedByMe: review.helpfulBy.includes(userId),
});

const addHelpful = async (id, user) => {
  const review = await getReview(id);
  const userId = getUserId(user);
  const account = await usersRepository.findUuidById(userId);
  if (!account) throw new HttpError(401, "El usuario del token no existe");
  if (review.usuarioId === account.uuid) {
    throw new HttpError(403, "No puedes marcar como útil tu propia reseña");
  }

  const updated = await interactionRepository.addHelpful(id, userId);
  if (!updated) throw new HttpError(404, "Reseña no encontrada");
  return responseForHelpful(updated, userId);
};

const removeHelpful = async (id, user) => {
  await getReview(id);
  const userId = getUserId(user);
  const updated = await interactionRepository.pullHelpful(id, userId);
  if (!updated) throw new HttpError(404, "Reseña no encontrada");
  return responseForHelpful(updated, userId);
};

module.exports = { createReply, deleteReply, addHelpful, removeHelpful };
