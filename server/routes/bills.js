const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/billController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/:id', ctrl.getById);

module.exports = router;
