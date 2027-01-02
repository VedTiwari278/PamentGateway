const jwt = require('jsonwebtoken');
const GoogleSheetIntegration = require('../models/GoogleSheetIntegration');
const {
  ensureEventTab,
  appendEventRow,
  readSheetRows,
} = require('../services/googleSheetsService');

const GOOGLE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/spreadsheets',
].join(' ');

const resolveExternalUserId = (req) =>
  String(
    req.query?.externalUserId ||
      req.body?.externalUserId ||
      req.headers['x-external-user-id'] ||
      'default'
  ).trim() || 'default';

exports.getConnectUrl = async (req, res) => {
  try {
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
    const redirectUri = (
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:5000/api/integrations/google/callback'
    ).trim();

    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        message: 'Google OAuth is not configured on the FluxPay server.',
      });
    }

    const externalUserId = resolveExternalUserId(req);
    const returnUrl = String(req.query?.returnUrl || '').trim();

    const state = jwt.sign(
      {
        userId: req.merchantConfig.user.toString(),
        externalUserId,
        returnUrl,
      },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: GOOGLE_SCOPES,
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    res.json({
      success: true,
      externalUserId,
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    });
  } catch (error) {
    console.error('Get connect URL error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate connect URL.' });
  }
};

exports.getSheetStatus = async (req, res) => {
  try {
    const externalUserId = resolveExternalUserId(req);
    const integration = await GoogleSheetIntegration.findOne({
      user: req.merchantConfig.user,
      externalUserId,
    }).lean();

    res.json({
      success: true,
      externalUserId,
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
    const externalUserId = resolveExternalUserId(req);
    const { eventKey, tabName, headers = [] } = req.body;
    const integration = await GoogleSheetIntegration.findOne({
      user: req.merchantConfig.user,
      externalUserId,
    });

    if (!integration?.isConnected) {
      return res.status(400).json({
        success: false,
        message: `Google Sheets is not connected for "${externalUserId}". Use GET /api/v1/sheets/connect-url first.`,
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
      externalUserId,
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
    const externalUserId = resolveExternalUserId(req);
    const { event, eventKey, row, data } = req.body;
    const targetEvent = event || eventKey;

    if (!targetEvent) {
      return res.status(400).json({ success: false, message: 'event name is required.' });
    }

    const integration = await GoogleSheetIntegration.findOne({
      user: req.merchantConfig.user,
      externalUserId,
    });
    if (!integration?.isConnected) {
      return res.status(400).json({
        success: false,
        message: `Google Sheets is not connected for "${externalUserId}".`,
      });
    }

    const result = await appendEventRow(integration, targetEvent, row, data);
    res.json({ success: true, externalUserId, ...result });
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
    const externalUserId = resolveExternalUserId(req);
    const cleanKey = String(req.params.event || '').trim().toLowerCase();
    const integration = await GoogleSheetIntegration.findOne({
      user: req.merchantConfig.user,
      externalUserId,
    });

    if (!integration?.isConnected) {
      return res.status(400).json({
        success: false,
        message: `Google Sheets is not connected for "${externalUserId}".`,
      });
    }

    const eventSheet = (integration.eventSheets || []).find((e) => e.eventKey === cleanKey);
    if (!eventSheet) {
      return res.status(404).json({ success: false, message: `Event sheet "${cleanKey}" not found.` });
    }

    const rows = await readSheetRows(integration, `'${eventSheet.tabName}'!A1:Z500`);
    res.json({
      success: true,
      externalUserId,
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

exports.disconnectExternalSheet = async (req, res) => {
  try {
    const externalUserId = resolveExternalUserId(req);
    await GoogleSheetIntegration.findOneAndUpdate(
      {
        user: req.merchantConfig.user,
        externalUserId,
      },
      {
        $set: {
          isConnected: false,
          accessTokenEncrypted: '',
          refreshTokenEncrypted: '',
          tokenExpiry: null,
        },
      }
    );
    res.json({
      success: true,
      externalUserId,
      message: 'Google Sheets disconnected. Your saved event sheets are preserved for reconnect.',
    });
  } catch (error) {
    console.error('Disconnect external sheet error:', error);
    res.status(500).json({ success: false, message: 'Failed to disconnect Google Sheets.' });
  }
};
