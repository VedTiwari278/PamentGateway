const express = require('express');
const router = express.Router();
const {
  getIntegrations,
  getGoogleAuthUrl,
  handleGoogleCallback,
  disconnectGoogle,
  createSheet,
  linkSheet,
  exportTransactionsToSheet,
  getSheetData,
} = require('../controllers/integrationController');
const { protect } = require('../middleware/authMiddleware');

// Public OAuth callback from Google (must be before protect middleware)
router.get('/google/callback', handleGoogleCallback);

router.use(protect);

router.get('/', getIntegrations);
router.get('/google/auth-url', getGoogleAuthUrl);
router.post('/google/create-sheet', createSheet);
router.post('/google/link-sheet', linkSheet);
router.post('/google/export', exportTransactionsToSheet);
router.get('/google/sheet-data', getSheetData);
router.delete('/google', disconnectGoogle);

module.exports = router;
