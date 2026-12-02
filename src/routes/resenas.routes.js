const { Router } = require("express");
const controller = require("../controllers/resena.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post("/", authenticateToken, controller.create);
router.patch("/:id", authenticateToken, controller.update);
router.delete("/:id", authenticateToken, controller.remove);

module.exports = router;
