const express = require('express');
const router = express.Router();
const {
  getSheetStatus,
  registerEventSheet,
  syncEvent,
  getEventRows,
} = require('../controllers/sheetApiController');
const { authenticateGateway } = require('../middleware/apiKeyMiddleware');

// Public API-key authenticated Google Sheets Sync endpoints (usable by any CRM/software)
router.use(authenticateGateway(false, false));

router.get('/status', getSheetStatus);
router.post('/events', registerEventSheet);
router.post('/sync', syncEvent);
router.get('/:event/rows', getEventRows);

module.exports = router;
