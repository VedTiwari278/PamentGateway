const jwt = require('jsonwebtoken');
const GoogleSheetIntegration = require('../models/GoogleSheetIntegration');
const Transaction = require('../models/Transaction');
const { encrypt } = require('../utils/crypto');
const {
  SHEET_HEADERS,
  createFluxPaySpreadsheet,
  formatTransactionRow,
  appendRowsToSheet,
  readSheetRows,
} = require('../services/googleSheetsService');

const GOOGLE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/spreadsheets',
].join(' ');

const getClientBaseUrl = () => {
  const firstOrigin = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
  return firstOrigin || 'http://localhost:5173';
};

const getGoogleOAuthConfig = () => ({
  clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  redirectUri: (
    process.env.GOOGLE_REDIRECT_URI ||
    'http://localhost:5000/api/integrations/google/callback'
  ).trim(),
});

exports.getIntegrations = async (req, res) => {
  try {
    const doc = await GoogleSheetIntegration.findOne({
      user: req.user._id,
      externalUserId: 'default',
    }).lean();
    res.json({
      success: true,
      googleSheets: doc
        ? {
            isConnected: Boolean(doc.isConnected),
            email: doc.email || '',
            spreadsheetId: doc.spreadsheetId || '',
            spreadsheetName: doc.spreadsheetName || '',
            updatedAt: doc.updatedAt,
          }
        : {
            isConnected: false,
            email: '',
            spreadsheetId: '',
            spreadsheetName: '',
            updatedAt: null,
          },
    });
  } catch (error) {
    console.error('Get integrations error:', error);
    res.status(500).json({ success: false, message: 'Failed to load integrations.' });
  }
};

exports.getGoogleAuthUrl = async (req, res) => {
  try {
    const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();

    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        message: 'Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
      });
    }

    const state = jwt.sign(
      { userId: req.user._id.toString(), externalUserId: 'default' },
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
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    });
  } catch (error) {
    console.error('Google auth URL error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate Google OAuth URL.' });
  }
};

let staleIndexChecked = false;
const ensureIndexesUpdated = async () => {
  if (staleIndexChecked) return;
  staleIndexChecked = true;
  try {
    const indexes = await GoogleSheetIntegration.collection.indexes();
    const oldUserIndex = indexes.find((idx) => idx.name === 'user_1' && idx.unique);
    if (oldUserIndex) {
      await GoogleSheetIntegration.collection.dropIndex('user_1');
      console.log('[GoogleSheets] Dropped stale unique index user_1');
    }
  } catch (err) {
    console.warn('[GoogleSheets] Index check note:', err.message);
  }
};

exports.handleGoogleCallback = async (req, res) => {
  const clientBase = getClientBaseUrl();
  let redirectFn = (status, reason = '') =>
    reason
      ? `${clientBase}/integrations?google=${status}&reason=${encodeURIComponent(reason)}`
      : `${clientBase}/integrations?google=${status}`;

  try {
    await ensureIndexesUpdated();
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      return res.redirect(redirectFn('error', oauthError));
    }

    if (!code || !state) {
      return res.redirect(redirectFn('error', 'missing_code_or_state'));
    }

    let decoded;
    try {
      decoded = jwt.verify(String(state), process.env.JWT_SECRET);
    } catch {
      return res.redirect(redirectFn('error', 'invalid_state'));
    }

    const userId = decoded?.userId;
    const externalUserId = String(decoded?.externalUserId || 'default').trim() || 'default';
    const returnUrl = String(decoded?.returnUrl || '').trim();
    redirectFn = (status, reason = '') => {
      if (returnUrl && /^https?:\/\//i.test(returnUrl)) {
        const sep = returnUrl.includes('?') ? '&' : '?';
        const base = `${returnUrl}${sep}google=${status}&externalUserId=${encodeURIComponent(
          externalUserId
        )}`;
        return reason ? `${base}&reason=${encodeURIComponent(reason)}` : base;
      }
      return reason
        ? `${clientBase}/integrations?google=${status}&reason=${encodeURIComponent(reason)}`
        : `${clientBase}/integrations?google=${status}`;
    };

    if (!userId) {
      return res.redirect(redirectFn('error', 'invalid_user'));
    }

    const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('Google token exchange failed:', tokenData);
      return res.redirect(`${clientBase}/integrations?google=error&reason=token_exchange_failed`);
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userInfo = await userInfoRes.json();

    const existing = await GoogleSheetIntegration.findOne({ user: userId, externalUserId });
    const tokenExpiry = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000)
      : null;

    const update = {
      user: userId,
      externalUserId,
      googleId: userInfo?.id || '',
      email: userInfo?.email || '',
      accessTokenEncrypted: encrypt(tokenData.access_token),
      tokenExpiry,
      isConnected: true,
    };

    if (tokenData.refresh_token) {
      update.refreshTokenEncrypted = encrypt(tokenData.refresh_token);
    } else if (existing?.refreshTokenEncrypted) {
      update.refreshTokenEncrypted = existing.refreshTokenEncrypted;
    }

    await GoogleSheetIntegration.findOneAndUpdate({ user: userId, externalUserId }, update, {
      upsert: true,
      new: true,
    });

    return res.redirect(redirectFn('connected'));
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return res.redirect(redirectFn('error', error.message || 'server_error'));
  }
};

exports.disconnectGoogle = async (req, res) => {
  try {
    await GoogleSheetIntegration.findOneAndUpdate(
      {
        user: req.user._id,
        externalUserId: 'default',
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
      message: 'Google Sheets disconnected. Your saved sheet config is preserved for reconnect.',
    });
  } catch (error) {
    console.error('Disconnect Google error:', error);
    res.status(500).json({ success: false, message: 'Failed to disconnect Google Sheets.' });
  }
};

exports.createSheet = async (req, res) => {
  try {
    const integration = await GoogleSheetIntegration.findOne({ user: req.user._id });
    if (!integration?.isConnected) {
      return res.status(400).json({ success: false, message: 'Connect Google account first.' });
    }

    const title = (req.body?.title || 'FluxPay Payments').trim();
    const result = await createFluxPaySpreadsheet(integration, title);

    res.status(201).json({
      success: true,
      message: 'Google Sheet created and linked!',
      ...result,
    });
  } catch (error) {
    console.error('Create Google Sheet error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to create Google Sheet.',
    });
  }
};

const extractSpreadsheetId = (input = '') => {
  const trimmed = String(input).trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
};

exports.linkSheet = async (req, res) => {
  try {
    const integration = await GoogleSheetIntegration.findOne({ user: req.user._id });
    if (!integration?.isConnected) {
      return res.status(400).json({ success: false, message: 'Connect Google account first.' });
    }

    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetId || req.body?.sheetUrl);
    if (!spreadsheetId) {
      return res.status(400).json({ success: false, message: 'Spreadsheet ID or URL is required.' });
    }

    integration.spreadsheetId = spreadsheetId;
    integration.spreadsheetName = (req.body?.spreadsheetName || 'Linked Google Sheet').trim();
    await integration.save();

    res.json({
      success: true,
      message: 'Google Sheet linked successfully!',
      spreadsheetId: integration.spreadsheetId,
      spreadsheetName: integration.spreadsheetName,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${integration.spreadsheetId}`,
    });
  } catch (error) {
    console.error('Link Google Sheet error:', error);
    res.status(500).json({ success: false, message: 'Failed to link Google Sheet.' });
  }
};

exports.exportTransactionsToSheet = async (req, res) => {
  try {
    const integration = await GoogleSheetIntegration.findOne({ user: req.user._id });
    if (!integration?.isConnected || !integration?.spreadsheetId) {
      return res.status(400).json({
        success: false,
        message: 'Connect Google and create/link a sheet first.',
      });
    }

    const transactions = await Transaction.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    if (transactions.length === 0) {
      return res.json({ success: true, exported: 0, message: 'No transactions to export.' });
    }

    const rows = [SHEET_HEADERS, ...transactions.map(formatTransactionRow)];
    const ok = await appendRowsToSheet(integration, rows);

    if (!ok) {
      return res.status(500).json({
        success: false,
        message: 'Failed to write rows to Google Sheet. Check sheet permissions.',
      });
    }

    res.json({
      success: true,
      exported: transactions.length,
      message: `Exported ${transactions.length} transactions to Google Sheet!`,
    });
  } catch (error) {
    console.error('Export to Google Sheet error:', error);
    res.status(500).json({ success: false, message: 'Export failed.' });
  }
};

exports.getSheetData = async (req, res) => {
  try {
    const integration = await GoogleSheetIntegration.findOne({ user: req.user._id });
    if (!integration?.isConnected || !integration?.spreadsheetId) {
      return res.status(400).json({
        success: false,
        message: 'Connect Google and create/link a sheet first.',
      });
    }

    const rows = await readSheetRows(integration);
    res.json({
      success: true,
      spreadsheetId: integration.spreadsheetId,
      spreadsheetName: integration.spreadsheetName || 'FluxPay Payments',
      rows,
    });
  } catch (error) {
    console.error('Read Google Sheet error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to load sheet data.',
    });
  }
};
