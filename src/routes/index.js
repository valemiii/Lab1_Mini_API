const { Router } = require("express");
const productRoutes = require("./product.routes");
const authRoutes = require("./auth.routes");
const orderRoutes = require("./order.routes");
const adminRoutes = require("./admin.routes");
const reviewRoutes = require("./review.routes");
const categoryRoutes = require("./category.routes");
const meRoutes = require("./me.routes");
const resenasRoutes = require("./resenas.routes");
const favoriteRoutes = require("./favorite.routes");
const userRoutes = require("./user.routes");

// Archivo principal de rutas: cada recurso se monta en su propio prefijo
const router = Router();

router.use("/products", productRoutes); // → /api/products · entidad principal del catálogo
router.use("/auth", authRoutes);
router.use("/orders", orderRoutes);
router.use("/admin", adminRoutes);
router.use(reviewRoutes);
router.use("/categories", categoryRoutes);
router.use("/me", meRoutes);
router.use("/resenas", resenasRoutes);
router.use("/favorites", favoriteRoutes);
router.use("/users", userRoutes);

module.exports = router;
