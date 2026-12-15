const { Router } = require("express");
const productController = require("../controllers/product.controller");
const resenasController = require("../controllers/resena.controller");
const rankingController = require("../controllers/ranking.controller");
const statsController = require("../controllers/stats.controller");
const { authenticateToken, requireRole } = require("../middlewares/auth");

// Leer el catálogo es público; modificarlo, solo ADMIN
const router = Router();
const onlyAdmin = [authenticateToken, requireRole("ADMIN")];

router.get("/", productController.list);
router.get("/ranking", rankingController.get);
router.get("/search", productController.search);
// Debe ir antes de /:id para dejar explícito que es una subruta de estadísticas.
router.get("/:id/reviews/summary", statsController.summary);
router.put("/:id/categories", onlyAdmin, productController.setCategories);
router.get("/:id", productController.getById);
router.get("/:id/resenas", resenasController.listByPadre); // U2 hito 6: :id = uuid del producto (público)
router.post("/", onlyAdmin, productController.create);
router.post("/lote", onlyAdmin, productController.createMany);
router.put("/:id", onlyAdmin, productController.update);
router.delete("/:id", onlyAdmin, productController.remove);

module.exports = router;
