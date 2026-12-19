const crypto = require('crypto');
const { decrypt } = require('../../utils/crypto');

const API_VERSION = '2023-08-01';

const getBaseUrl = (env) =>
  env === 'PRODUCTION' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

const isConfigured = (config) =>
  Boolean(config?.cashfreeAppId && config?.cashfreeSecretKeyEncrypted);

const getDecryptedSecrets = (config) => ({
  secretKey: config?.cashfreeSecretKeyEncrypted ? decrypt(config.cashfreeSecretKeyEncrypted) : '',
  webhookSecret: config?.cashfreeWebhookSecretEncrypted
    ? decrypt(config.cashfreeWebhookSecretEncrypted)
    : '',
});

const getHeaders = (config, secrets) => ({
  'Content-Type': 'application/json',
  'x-api-version': API_VERSION,
  'x-client-id': config.cashfreeAppId,
  'x-client-secret': secrets.secretKey,
});

const createOrder = async ({
  config,
  secrets,
  amountInSubunits,
  currency,
  receipt,
  customerEmail,
  customerPhone,
  returnUrl,
  notes = {},
}) => {
  const orderId = receipt || `cf_${Date.now()}`;
  const orderAmount = Number((amountInSubunits / 100).toFixed(2));

  const payload = {
    order_id: orderId,
    order_amount: orderAmount,
    order_currency: (currency || 'INR').toUpperCase(),
    customer_details: {
      customer_id: `cust_${String(config.user).slice(-8)}_${Date.now().toString().slice(-5)}`,
      customer_email: customerEmail || 'customer@example.com',
      customer_phone: customerPhone || '9999999999',
    },
    order_meta: returnUrl ? { return_url: returnUrl } : undefined,
    order_note: notes?.note || undefined,
  };

  const response = await fetch(`${getBaseUrl(config.cashfreeEnv)}/orders`, {
    method: 'POST',
    headers: getHeaders(config, secrets),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data?.payment_session_id) {
    const err = new Error(
      data?.message || 'Cashfree did not return a payment_session_id. Please verify your Cashfree credentials.'
    );
    err.statusCode = response.status === 401 ? 401 : response.status || 500;
    throw err;
  }

  return {
    orderId: data.order_id,
    amount: amountInSubunits,
    currency: data.order_currency || currency.toUpperCase(),
    receipt: orderId,
    clientPayload: {
      paymentSessionId: data.payment_session_id,
      environment: config.cashfreeEnv === 'PRODUCTION' ? 'production' : 'sandbox',
    },
  };
};

const verifyPayment = async ({ config, secrets, body }) => {
  const orderId = body.orderId || body.order_id;

  if (!orderId) {
    return {
      validRequest: false,
      verified: false,
      message: 'orderId is required for Cashfree verification.',
    };
  }

  const baseUrl = getBaseUrl(config.cashfreeEnv);
  const headers = getHeaders(config, secrets);

  const orderRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers,
  });
  const orderData = await orderRes.json();

  if (!orderRes.ok) {
    return {
      validRequest: true,
      verified: false,
      orderId,
      paymentId: '',
      signature: '',
      status: 'FAILED',
      message: orderData?.message || 'Unable to fetch Cashfree order status.',
    };
  }

  const isPaid = orderData.order_status === 'PAID';
  let paymentId = '';

  if (isPaid) {
    const paymentsRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
      method: 'GET',
      headers,
    });
    if (paymentsRes.ok) {
      const payments = await paymentsRes.json();
      const successPayment = Array.isArray(payments)
        ? payments.find((p) => p.payment_status === 'SUCCESS') || payments[0]
        : null;
      paymentId = successPayment?.cf_payment_id ? String(successPayment.cf_payment_id) : '';
    }
  }

  return {
    validRequest: true,
    verified: isPaid,
    orderId,
    paymentId,
    signature: '',
    status: isPaid ? 'PAID' : 'FAILED',
    message: isPaid ? 'Cashfree payment verified.' : `Order status is ${orderData.order_status}.`,
  };
};

const refundPayment = async ({ config, secrets, orderId, amount }) => {
  if (!orderId || !amount) {
    const err = new Error('orderId and amount are required for Cashfree refund.');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetch(
    `${getBaseUrl(config.cashfreeEnv)}/orders/${encodeURIComponent(orderId)}/refunds`,
    {
      method: 'POST',
      headers: getHeaders(config, secrets),
      body: JSON.stringify({
        refund_amount: Number(amount),
        refund_id: `ref_${Date.now()}`,
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data?.message || 'Cashfree refund failed.');
    err.statusCode = response.status || 500;
    throw err;
  }

  return data;
};

const parseWebhook = ({ secrets, headers, rawBody, body }) => {
  const secret = secrets.webhookSecret || secrets.secretKey;
  if (!secret) {
    return { configured: false, valid: false };
  }

  const signature = headers['x-webhook-signature'];
  const timestamp = headers['x-webhook-timestamp'];
  if (!signature || !timestamp) {
    return { configured: true, valid: false };
  }

  const signedPayload = `${timestamp}${rawBody || JSON.stringify(body)}`;
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('base64');

  if (expectedSignature !== signature) {
    return { configured: true, valid: false };
  }

  const type = body?.type;
  const orderId = body?.data?.order?.order_id || '';
  const paymentId = body?.data?.payment?.cf_payment_id
    ? String(body.data.payment.cf_payment_id)
    : '';

  let nextStatus = null;
  if (type === 'PAYMENT_SUCCESS_WEBHOOK') nextStatus = 'PAID';
  if (type === 'PAYMENT_FAILED_WEBHOOK' || type === 'PAYMENT_USER_DROPPED_WEBHOOK') {
    nextStatus = 'FAILED';
  }
  if (type === 'REFUND_STATUS_WEBHOOK' && body?.data?.refund?.refund_status === 'SUCCESS') {
    nextStatus = 'REFUNDED';
  }

  return {
    configured: true,
    valid: true,
    orderId,
    paymentId,
    nextStatus,
  };
};

const createPaymentLink = async ({
  config,
  secrets,
  amountInSubunits,
  currency = 'INR',
  description,
  customerEmail,
  customerPhone,
  returnUrl,
}) => {
  const linkId = `plink_${Date.now()}`;
  const linkAmount = Number((amountInSubunits / 100).toFixed(2));

  const payload = {
    link_id: linkId,
    link_amount: linkAmount,
    link_currency: (currency || 'INR').toUpperCase(),
    link_purpose: description || `${config.businessName || 'FluxPay'} Payment`,
    customer_details: {
      customer_phone: customerPhone || '9999999999',
      customer_email: customerEmail || 'customer@example.com',
    },
    link_notify: {
      send_sms: false,
      send_email: false,
    },
    link_meta: returnUrl ? { return_url: returnUrl } : undefined,
  };

  const response = await fetch(`${getBaseUrl(config.cashfreeEnv)}/links`, {
    method: 'POST',
    headers: getHeaders(config, secrets),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data?.link_url) {
    const err = new Error(data?.message || 'Failed to create Cashfree payment link.');
    err.statusCode = response.status === 401 ? 401 : response.status || 500;
    throw err;
  }

  return {
    linkId: data.link_id || linkId,
    paymentUrl: data.link_url,
    amount: amountInSubunits,
    currency: (data.link_currency || currency || 'INR').toUpperCase(),
  };
};

module.exports = {
  provider: 'cashfree',
  isConfigured,
  getDecryptedSecrets,
  createOrder,
  createPaymentLink,
  verifyPayment,
  refundPayment,
  parseWebhook,
};
