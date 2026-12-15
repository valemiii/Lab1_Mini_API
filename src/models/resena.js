const mongoose = require("mongoose");
const validator = require("validator");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ESTADOS_RESENA = ["pendiente", "publicada", "oculta"];

const replySchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  author: { type: String, required: true },
  text: { type: String, required: true, trim: true, minlength: 3, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

const respuestaEmpresaSchema = new mongoose.Schema(
  {
    mensaje: {
      type: String,
      required: [true, "respuestaEmpresa.mensaje es obligatorio"],
      minlength: [1, "respuestaEmpresa.mensaje no puede estar vacío"],
      maxlength: [1000, "respuestaEmpresa.mensaje no puede superar 1000 caracteres"],
      trim: true,
    },
    fecha: {
      type: Date,
      required: [true, "respuestaEmpresa.fecha es obligatoria"],
      default: Date.now,
    },
  },
  { _id: false }
);

const resenaSchema = new mongoose.Schema(
  {
    productoId: {
      type: String,
      required: [true, "productoId es obligatorio"],
      match: [UUID_REGEX, "productoId debe tener formato UUID válido"],
    },
    usuarioId: {
      type: String,
      required: [true, "usuarioId es obligatorio"],
      match: [UUID_REGEX, "usuarioId debe tener formato UUID válido"],
    },
    calificacion: {
      type: Number,
      required: [true, "calificacion es obligatoria"],
      min: [1, "calificacion debe ser como mínimo 1"],
      max: [5, "calificacion debe ser como máximo 5"],
      validate: {
        validator: Number.isInteger,
        message: "calificacion debe ser un número entero",
      },
    },
    comentario: {
      type: String,
      required: [true, "comentario es obligatorio"],
      minlength: [10, "comentario debe tener al menos 10 caracteres"],
      maxlength: [1000, "comentario no puede superar 1000 caracteres"],
    },
    imagenes: {
      type: [
        {
          type: String,
          validate: {
            validator: (value) =>
              validator.isURL(value, {
                protocols: ["http", "https"],
                require_protocol: true,
                require_valid_protocol: true,
                require_tld: false,
              }),
            message: "cada imagen debe ser una URL HTTP o HTTPS válida",
          },
        },
      ],
      default: undefined,
      validate: {
        validator: (imagenes) => imagenes.length <= 5,
        message: "imagenes admite como máximo 5 URL",
      },
    },
    fechaCreacion: {
      type: Date,
      default: Date.now,
    },
    respuestaEmpresa: {
      type: respuestaEmpresaSchema,
      default: undefined,
    },
    replies: { type: [replySchema], default: [] },
    helpfulBy: { type: [Number], default: [] },
    estado: {
      type: String,
      enum: {
        values: ESTADOS_RESENA,
        message: "estado debe ser uno de: pendiente, publicada u oculta",
      },
      default: "pendiente",
    },
    // Campos usados por las estadísticas del Taller U2 · Tarjeta B.
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: "tags admite como máximo 10 elementos",
      },
    },
    channel: {
      type: String,
      enum: ["WEB", "MOBILE"],
      default: "WEB",
    },
  },
  {
    collection: "resenas",
    timestamps: true, // createdAt y updatedAt (U2 · Parte 2); fechaCreacion del hito 3 se conserva
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

resenaSchema.virtual("estrellas").get(function () {
  return "★".repeat(this.calificacion || 0);
});

resenaSchema.virtual("helpfulCount").get(function () {
  return this.helpfulBy.length;
});

resenaSchema.pre("validate", function () {
  if (typeof this.comentario === "string") {
    this.comentario = this.comentario.trim();
  }
});

// Consulta más frecuente (hito 2): "las reseñas de un producto, las más recientes primero"
// Primero el campo de igualdad (productoId) y luego el de orden (createdAt descendente).
resenaSchema.index({ productoId: 1, createdAt: -1 });

module.exports =
  mongoose.models.Resena || mongoose.model("Resena", resenaSchema, "resenas");
