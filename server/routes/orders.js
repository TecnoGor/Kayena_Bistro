const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', authenticate, ctrl.create);
router.post('/:id/items', authenticate, ctrl.addItem);
router.patch('/:id/items/:itemId/qty', authenticate, ctrl.updateItemQty);
router.delete('/:id/items/:itemId', authenticate, ctrl.removeItem);
router.patch('/:id/close', authenticate, ctrl.close);
router.patch('/:id/cancel', authenticate, ctrl.cancel);

module.exports = router;
