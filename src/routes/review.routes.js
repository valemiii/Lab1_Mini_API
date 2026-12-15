const { Router } = require('express');
const c = require('../controllers/review.controller');
const interactions = require('../controllers/interaction.controller');
const statsController = require('../controllers/stats.controller');
const { authenticateToken } = require('../middlewares/auth');
const router = Router();
router.post('/products/:id/reviews', authenticateToken, c.create);
router.get('/products/:id/reviews', c.list);
// Va antes de /reviews/:id para que "stats/monthly" no se interprete como id.
router.get('/reviews/stats/monthly', statsController.monthly);
router.delete('/reviews/:id', authenticateToken, c.remove);
router.post('/reviews/:id/replies', authenticateToken, interactions.createReply);
router.delete('/reviews/:id/replies/:replyId', authenticateToken, interactions.deleteReply);
router.put('/reviews/:id/helpful', authenticateToken, interactions.addHelpful);
router.delete('/reviews/:id/helpful', authenticateToken, interactions.removeHelpful);
module.exports = router;
