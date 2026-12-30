const express = require('express');
const router = express.Router();
const {
  getIntegrations,
  getGoogleAuthUrl,
  handleGoogleCallback,
  disconnectGoogle,
} = require('../controllers/integrationController');
const { protect } = require('../middleware/authMiddleware');

// Public OAuth callback from Google (must be before protect middleware)
router.get('/google/callback', handleGoogleCallback);

router.use(protect);

router.get('/', getIntegrations);
router.get('/google/auth-url', getGoogleAuthUrl);
router.delete('/google', disconnectGoogle);

module.exports = router;
