const express = require('express');
const router = express.Router();
const {
  getConnectUrl,
  getSheetStatus,
  registerEventSheet,
  syncEvent,
  getEventRows,
  disconnectExternalSheet,
} = require('../controllers/sheetApiController');
const { authenticateGateway } = require('../middleware/apiKeyMiddleware');

// Public API-key authenticated Google Sheets Sync endpoints (usable by any CRM/software)
router.use(authenticateGateway(false, false));

router.get('/connect-url', getConnectUrl);
router.get('/status', getSheetStatus);
router.post('/events', registerEventSheet);
router.post('/sync', syncEvent);
router.get('/:event/rows', getEventRows);
router.delete('/disconnect', disconnectExternalSheet);

module.exports = router;
