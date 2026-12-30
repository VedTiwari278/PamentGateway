const jwt = require('jsonwebtoken');
const GoogleSheetIntegration = require('../models/GoogleSheetIntegration');
const { encrypt } = require('../utils/crypto');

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
    const doc = await GoogleSheetIntegration.findOne({ user: req.user._id }).lean();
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

    const state = jwt.sign({ userId: req.user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: '10m',
    });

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

exports.handleGoogleCallback = async (req, res) => {
  const clientBase = getClientBaseUrl();
  try {
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      return res.redirect(`${clientBase}/integrations?google=error&reason=${encodeURIComponent(oauthError)}`);
    }

    if (!code || !state) {
      return res.redirect(`${clientBase}/integrations?google=error&reason=missing_code_or_state`);
    }

    let decoded;
    try {
      decoded = jwt.verify(String(state), process.env.JWT_SECRET);
    } catch {
      return res.redirect(`${clientBase}/integrations?google=error&reason=invalid_state`);
    }

    const userId = decoded?.userId;
    if (!userId) {
      return res.redirect(`${clientBase}/integrations?google=error&reason=invalid_user`);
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

    const existing = await GoogleSheetIntegration.findOne({ user: userId });
    const tokenExpiry = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000)
      : null;

    const update = {
      user: userId,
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

    await GoogleSheetIntegration.findOneAndUpdate({ user: userId }, update, {
      upsert: true,
      new: true,
    });

    return res.redirect(`${clientBase}/integrations?google=connected`);
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return res.redirect(`${clientBase}/integrations?google=error&reason=server_error`);
  }
};

exports.disconnectGoogle = async (req, res) => {
  try {
    await GoogleSheetIntegration.findOneAndDelete({ user: req.user._id });
    res.json({ success: true, message: 'Google Sheets disconnected.' });
  } catch (error) {
    console.error('Disconnect Google error:', error);
    res.status(500).json({ success: false, message: 'Failed to disconnect Google Sheets.' });
  }
};
