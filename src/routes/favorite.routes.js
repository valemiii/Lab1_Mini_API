const { Router } = require("express");
const favoriteController = require("../controllers/favorite.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();

router.post("/", authenticateToken, favoriteController.create);
router.get("/", authenticateToken, favoriteController.list);
router.delete("/:productId", authenticateToken, favoriteController.remove);

module.exports = router;
