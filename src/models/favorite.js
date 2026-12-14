const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
  {
    userId: { type: Number, required: true },
    productId: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true, maxlength: 100 },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "favorites" }
);

favoriteSchema.index({ userId: 1, productId: 1 }, { unique: true });
favoriteSchema.index({ userId: 1, createdAt: -1 });

module.exports =
  mongoose.models.Favorite || mongoose.model("Favorite", favoriteSchema, "favorites");
