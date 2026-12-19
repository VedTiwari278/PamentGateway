const express = require('express');
const router = express.Router();
const {
  getConfig,
  saveConfig,
  regenerateKeys,
  getDashboardStats,
  getTransactions,
  createPaymentLink,
} = require('../controllers/merchantController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/config', getConfig);
router.put('/config', saveConfig);
router.post('/regenerate-keys', regenerateKeys);
router.get('/stats', getDashboardStats);
router.get('/transactions', getTransactions);
router.post('/payment-link', createPaymentLink);

module.exports = router;
