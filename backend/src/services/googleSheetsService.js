const GoogleSheetIntegration = require('../models/GoogleSheetIntegration');
const { decrypt, encrypt } = require('../utils/crypto');

const SHEET_HEADERS = [
  'Date',
  'Gateway',
  'Order ID',
  'Payment ID',
  'Amount',
  'Currency',
  'Status',
  'Customer Email',
  'Receipt',
];

const getGoogleAccessToken = async (integration) => {
  if (!integration || !integration.isConnected) return null;

  const isExpired =
    !integration.tokenExpiry || new Date(integration.tokenExpiry).getTime() <= Date.now() + 60_000;

  if (!isExpired && integration.accessTokenEncrypted) {
    return decrypt(integration.accessTokenEncrypted);
  }

  if (!integration.refreshTokenEncrypted) {
    return integration.accessTokenEncrypted ? decrypt(integration.accessTokenEncrypted) : null;
  }

  const refreshToken = decrypt(integration.refreshTokenEncrypted);
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret || !refreshToken) return null;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    console.warn('[GoogleSheets] Token refresh failed:', data?.error || res.status);
    return null;
  }

  integration.accessTokenEncrypted = encrypt(data.access_token);
  integration.tokenExpiry = data.expires_in
    ? new Date(Date.now() + Number(data.expires_in) * 1000)
    : null;
  await integration.save();

  return data.access_token;
};

const formatTransactionRow = (tx) => [
  tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-IN') : new Date().toLocaleString('en-IN'),
  (tx.provider || 'razorpay').toUpperCase(),
  tx.providerOrderId || tx.razorpayOrderId || '',
  tx.providerPaymentId || tx.razorpayPaymentId || '',
  ((Number(tx.amount) || 0) / 100).toFixed(2),
  tx.currency || 'INR',
  tx.status || 'CREATED',
  tx.customerEmail || '',
  tx.receipt || '',
];

const createFluxPaySpreadsheet = async (integration, title = 'FluxPay Payments') => {
  const accessToken = await getGoogleAccessToken(integration);
  if (!accessToken) {
    const err = new Error('Google access token missing or expired. Please reconnect Google.');
    err.statusCode = 401;
    throw err;
  }

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [{ properties: { title: 'Payments' } }],
    }),
  });

  const created = await createRes.json();
  if (!createRes.ok || !created.spreadsheetId) {
    const err = new Error(created?.error?.message || 'Failed to create Google Sheet.');
    err.statusCode = createRes.status || 500;
    throw err;
  }

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values/Payments!A1:I1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [SHEET_HEADERS] }),
    }
  );

  integration.spreadsheetId = created.spreadsheetId;
  integration.spreadsheetName = created.properties?.title || title;
  await integration.save();

  return {
    spreadsheetId: integration.spreadsheetId,
    spreadsheetName: integration.spreadsheetName,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${integration.spreadsheetId}`,
  };
};

const appendRowsToSheet = async (integration, rows) => {
  if (!integration?.isConnected || !integration?.spreadsheetId || rows.length === 0) return false;
  const accessToken = await getGoogleAccessToken(integration);
  if (!accessToken) return false;

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      integration.spreadsheetId
    )}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    console.warn('[GoogleSheets] Append failed:', errBody?.error?.message || res.status);
    return false;
  }
  return true;
};

const syncTransactionToSheet = async (userId, tx) => {
  try {
    if (!userId || !tx) return false;
    const integration = await GoogleSheetIntegration.findOne({
      user: userId,
      externalUserId: 'default',
    });
    if (!integration?.isConnected || !integration?.spreadsheetId) return false;
    return await appendRowsToSheet(integration, [formatTransactionRow(tx)]);
  } catch (err) {
    console.warn('[GoogleSheets] Auto-sync skipped:', err.message);
    return false;
  }
};

const readSheetRows = async (integration, range = 'A1:I500') => {
  if (!integration?.isConnected || !integration?.spreadsheetId) {
    const err = new Error('No Google Sheet linked.');
    err.statusCode = 400;
    throw err;
  }

  const accessToken = await getGoogleAccessToken(integration);
  if (!accessToken) {
    const err = new Error('Google access token missing or expired. Please reconnect Google.');
    err.statusCode = 401;
    throw err;
  }

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      integration.spreadsheetId
    )}/values/${encodeURIComponent(range)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error?.message || 'Failed to read Google Sheet.');
    err.statusCode = res.status || 500;
    throw err;
  }

  return Array.isArray(data.values) ? data.values : [];
};

const ensureEventTab = async (integration, { eventKey, tabName, headers = [] }) => {
  if (!integration?.isConnected) {
    const err = new Error('Google account is not connected.');
    err.statusCode = 400;
    throw err;
  }

  const cleanKey = String(eventKey || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  const cleanTab = String(tabName || eventKey || '').trim();
  const cleanHeaders = Array.isArray(headers)
    ? headers.map((h) => String(h).trim()).filter(Boolean)
    : [];

  if (!cleanKey || !cleanTab) {
    const err = new Error('eventKey and tabName are required.');
    err.statusCode = 400;
    throw err;
  }

  if (!integration.spreadsheetId) {
    await createFluxPaySpreadsheet(integration, 'FluxPay Sync Hub');
  }

  const accessToken = await getGoogleAccessToken(integration);
  if (!accessToken) {
    const err = new Error('Google access token expired. Please reconnect Google.');
    err.statusCode = 401;
    throw err;
  }

  // Create new tab (ignore if already exists)
  const addRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      integration.spreadsheetId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [{ addSheet: { properties: { title: cleanTab } } }],
      }),
    }
  );

  if (!addRes.ok) {
    const addErr = await addRes.json().catch(() => ({}));
    const msg = addErr?.error?.message || '';
    if (!msg.toLowerCase().includes('already exists')) {
      console.warn('[GoogleSheets] addSheet warning:', msg);
    }
  }

  if (cleanHeaders.length > 0) {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        integration.spreadsheetId
      )}/values/${encodeURIComponent(`'${cleanTab}'!A1`)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: [cleanHeaders] }),
      }
    );
  }

  const existingIndex = (integration.eventSheets || []).findIndex((e) => e.eventKey === cleanKey);
  const entry = {
    eventKey: cleanKey,
    tabName: cleanTab,
    spreadsheetId: integration.spreadsheetId,
    headers: cleanHeaders,
    autoSync: true,
  };

  if (existingIndex >= 0) {
    integration.eventSheets[existingIndex] = {
      ...integration.eventSheets[existingIndex].toObject(),
      ...entry,
    };
  } else {
    integration.eventSheets.push(entry);
  }
  await integration.save();

  return entry;
};

const appendEventRow = async (integration, eventKey, row, dataObj) => {
  const cleanKey = String(eventKey || '').trim().toLowerCase();
  const eventSheet = (integration.eventSheets || []).find((e) => e.eventKey === cleanKey);

  if (!eventSheet) {
    const err = new Error(`Event sheet "${cleanKey}" is not registered yet.`);
    err.statusCode = 404;
    throw err;
  }

  if (!eventSheet.autoSync) {
    return { synced: false, message: `Auto-sync is paused for "${cleanKey}".` };
  }

  let valuesRow = [];
  if (Array.isArray(row)) {
    valuesRow = row;
  } else if (dataObj && typeof dataObj === 'object') {
    if (eventSheet.headers && eventSheet.headers.length > 0) {
      valuesRow = eventSheet.headers.map((h) => dataObj[h] ?? '');
    } else {
      valuesRow = Object.values(dataObj);
    }
  } else {
    const err = new Error('Provide either "row" array or "data" object.');
    err.statusCode = 400;
    throw err;
  }

  const accessToken = await getGoogleAccessToken(integration);
  if (!accessToken) {
    const err = new Error('Google access token expired. Please reconnect Google.');
    err.statusCode = 401;
    throw err;
  }

  const targetSpreadsheetId = eventSheet.spreadsheetId || integration.spreadsheetId;
  const targetRange = `'${eventSheet.tabName}'!A1`;

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      targetSpreadsheetId
    )}/values/${encodeURIComponent(targetRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [valuesRow] }),
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(errBody?.error?.message || 'Failed to append row to Google Sheet.');
    err.statusCode = res.status || 500;
    throw err;
  }

  return { synced: true, tabName: eventSheet.tabName, eventKey: cleanKey };
};

module.exports = {
  SHEET_HEADERS,
  getGoogleAccessToken,
  formatTransactionRow,
  createFluxPaySpreadsheet,
  appendRowsToSheet,
  readSheetRows,
  ensureEventTab,
  appendEventRow,
  syncTransactionToSheet,
};
