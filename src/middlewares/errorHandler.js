// Manejador de errores: 4 parámetros. Responde siempre en JSON.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === "ValidationError" && err.errors) {
    return res.status(400).json({
      error: "Error de validación",
      detalles: Object.values(err.errors).map((fieldError) => ({
        campo: fieldError.path,
        mensaje: fieldError.message,
      })),
    });
  }
  // Mongoose: id con formato inválido o tipo incorrecto (ej. /resenas/abc)
  if (err.name === "CastError") {
    return res.status(400).json({ error: `Valor inválido para ${err.path}` });
  }
  const isMalformedJson =err.type === "entity.parse.failed";
  const prismaCode = err.code;
  const requestedStatus = Number(err.status || err.statusCode);
  // P2002: único repetido · P2003: una FK con Restrict impide borrar · P2025: no existe
  const status = isMalformedJson ? 400 : prismaCode === "P2002" || prismaCode === "P2003" || prismaCode === 11000 ? 409 : prismaCode === "P2025" ? 404 : requestedStatus >= 400 && requestedStatus < 600 ? requestedStatus : 500;
  const isInternalError = status === 500;
  const message = isMalformedJson
    ? "El cuerpo de la solicitud contiene JSON mal formado"
    : prismaCode === "P2002" ? "Ya existe un registro con ese valor"
    : prismaCode === 11000 ? "Ya existe un registro con ese valor"
    : prismaCode === "P2003" ? "No se puede eliminar: el registro está relacionado con otros datos"
    : prismaCode === "P2025" ? "Registro no encontrado"
    : isInternalError
      ? "Error interno del servidor"
      : err.message || "Solicitud incorrecta";
  const payload = { error: message };

  if (isInternalError && process.env.NODE_ENV !== "production") {
    payload.stack = err.stack;
  }

  res.status(status).json(payload);
};

module.exports = errorHandler;
