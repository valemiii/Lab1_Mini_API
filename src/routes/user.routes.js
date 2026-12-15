const { Router } = require("express");
const resenaController = require("../controllers/resena.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();

router.get("/me/reviews", authenticateToken, resenaController.listMine);

module.exports = router;
