const GoogleSheetIntegration = require('../models/GoogleSheetIntegration');
const {
  ensureEventTab,
  appendEventRow,
  readSheetRows,
} = require('../services/googleSheetsService');

exports.getSheetStatus = async (req, res) => {
  try {
    const integration = await GoogleSheetIntegration.findOne({ user: req.merchantConfig.user }).lean();
    res.json({
      success: true,
      isConnected: Boolean(integration?.isConnected),
      email: integration?.email || '',
      spreadsheetId: integration?.spreadsheetId || '',
      spreadsheetName: integration?.spreadsheetName || '',
      eventSheets: integration?.eventSheets || [],
    });
  } catch (error) {
    console.error('Get sheet status error:', error);
    res.status(500).json({ success: false, message: 'Failed to load sheet status.' });
  }
};

exports.registerEventSheet = async (req, res) => {
  try {
    const { eventKey, tabName, headers = [] } = req.body;
    const integration = await GoogleSheetIntegration.findOne({ user: req.merchantConfig.user });

    if (!integration?.isConnected) {
      return res.status(400).json({
        success: false,
        message: 'Google Sheets is not connected yet. Connect via FluxPay Integrations page.',
      });
    }

    const parsedHeaders = Array.isArray(headers)
      ? headers
      : String(headers || '')
          .split(',')
          .map((h) => h.trim())
          .filter(Boolean);

    const entry = await ensureEventTab(integration, {
      eventKey,
      tabName: tabName || eventKey,
      headers: parsedHeaders,
    });

    res.status(201).json({
      success: true,
      message: `Event sheet "${entry.tabName}" is ready.`,
      eventSheet: entry,
      spreadsheetId: integration.spreadsheetId,
    });
  } catch (error) {
    console.error('Register event sheet error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to register event sheet.',
    });
  }
};

exports.syncEvent = async (req, res) => {
  try {
    const { event, eventKey, row, data } = req.body;
    const targetEvent = event || eventKey;

    if (!targetEvent) {
      return res.status(400).json({ success: false, message: 'event name is required.' });
    }

    const integration = await GoogleSheetIntegration.findOne({ user: req.merchantConfig.user });
    if (!integration?.isConnected) {
      return res.status(400).json({
        success: false,
        message: 'Google Sheets is not connected yet. Connect via FluxPay Integrations page.',
      });
    }

    const result = await appendEventRow(integration, targetEvent, row, data);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Sync event error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to sync event row.',
    });
  }
};

exports.getEventRows = async (req, res) => {
  try {
    const cleanKey = String(req.params.event || '').trim().toLowerCase();
    const integration = await GoogleSheetIntegration.findOne({ user: req.merchantConfig.user });

    if (!integration?.isConnected) {
      return res.status(400).json({ success: false, message: 'Google Sheets is not connected.' });
    }

    const eventSheet = (integration.eventSheets || []).find((e) => e.eventKey === cleanKey);
    if (!eventSheet) {
      return res.status(404).json({ success: false, message: `Event sheet "${cleanKey}" not found.` });
    }

    const rows = await readSheetRows(integration, `'${eventSheet.tabName}'!A1:Z500`);
    res.json({
      success: true,
      eventKey: cleanKey,
      tabName: eventSheet.tabName,
      rows,
    });
  } catch (error) {
    console.error('Get event rows error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to fetch event sheet rows.',
    });
  }
};
