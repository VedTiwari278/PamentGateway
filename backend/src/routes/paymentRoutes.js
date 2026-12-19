const express = require('express');
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  refundPayment,
  handleWebhook,
} = require('../controllers/paymentController');
const { authenticateGateway } = require('../middleware/apiKeyMiddleware');

// Option A public/client-callable endpoints (authenticated via x-public-key)
router.post('/create-order', authenticateGateway(false), createOrder);
router.post('/verify', authenticateGateway(false), verifyPayment);

// Server-to-server only (requires x-secret-key)
router.post('/refund', authenticateGateway(true), refundPayment);

// Gateway webhook endpoints per tenant (supports optional /:provider)
router.post('/webhook/:publicKey', handleWebhook);
router.post('/webhook/:publicKey/:provider', handleWebhook);

module.exports = router;
