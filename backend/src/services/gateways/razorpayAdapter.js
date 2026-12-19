const crypto = require('crypto');
const Razorpay = require('razorpay');
const { decrypt } = require('../../utils/crypto');

const isConfigured = (config) =>
  Boolean(config?.razorpayKeyId && config?.razorpayKeySecretEncrypted);

const getDecryptedSecrets = (config) => ({
  keySecret: config?.razorpayKeySecretEncrypted ? decrypt(config.razorpayKeySecretEncrypted) : '',
  webhookSecret: config?.webhookSecretEncrypted ? decrypt(config.webhookSecretEncrypted) : '',
});

const createOrder = async ({ config, secrets, amountInSubunits, currency, receipt, notes = {} }) => {
  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: secrets.keySecret,
  });

  const order = await razorpay.orders.create({
    amount: amountInSubunits,
    currency: currency.toUpperCase(),
    receipt: receipt || `rcpt_${Date.now()}`,
    notes,
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    receipt: order.receipt,
    clientPayload: {
      razorpayKeyId: config.razorpayKeyId,
    },
  };
};

const verifyPayment = async ({ secrets, body }) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return {
      validRequest: false,
      verified: false,
      message: 'Missing Razorpay payment verification fields.',
    };
  }

  const expectedSignature = crypto
    .createHmac('sha256', secrets.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const isAuthentic = expectedSignature === razorpay_signature;

  return {
    validRequest: true,
    verified: isAuthentic,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    status: isAuthentic ? 'PAID' : 'FAILED',
    message: isAuthentic ? 'Payment verified.' : 'Invalid payment signature.',
  };
};

const refundPayment = async ({ config, secrets, paymentId, amount }) => {
  if (!paymentId) {
    const err = new Error('paymentId is required for Razorpay refund.');
    err.statusCode = 400;
    throw err;
  }

  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: secrets.keySecret,
  });

  const refundPayload = amount ? { amount: Math.round(Number(amount) * 100) } : {};
  return razorpay.payments.refund(paymentId, refundPayload);
};

const parseWebhook = ({ secrets, headers, rawBody, body }) => {
  const signature = headers['x-razorpay-signature'];
  if (!secrets.webhookSecret) {
    return { configured: false, valid: false };
  }

  const expectedSignature = crypto
    .createHmac('sha256', secrets.webhookSecret)
    .update(rawBody || JSON.stringify(body))
    .digest('hex');

  if (expectedSignature !== signature) {
    return { configured: true, valid: false };
  }

  const event = body?.event;
  const paymentEntity = body?.payload?.payment?.entity;
  const paymentLinkEntity = body?.payload?.payment_link?.entity;

  let nextStatus = null;
  if (event === 'payment.captured' || event === 'payment_link.paid') nextStatus = 'PAID';
  if (event === 'payment.failed' || event === 'payment_link.expired' || event === 'payment_link.cancelled') {
    nextStatus = 'FAILED';
  }
  if (event === 'refund.created') nextStatus = 'REFUNDED';

  return {
    configured: true,
    valid: true,
    orderId: paymentLinkEntity?.id || paymentEntity?.order_id || '',
    paymentId: paymentEntity?.id || paymentLinkEntity?.payments?.[0]?.payment_id || '',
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
  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: secrets.keySecret,
  });

  const payload = {
    amount: amountInSubunits,
    currency: currency.toUpperCase(),
    description: description || `${config.businessName || 'FluxPay'} Payment`,
    customer: {
      email: customerEmail || undefined,
      contact: customerPhone || undefined,
    },
    notify: {
      sms: false,
      email: Boolean(customerEmail),
    },
    callback_url: returnUrl || undefined,
    callback_method: returnUrl ? 'get' : undefined,
  };

  const link = await razorpay.paymentLink.create(payload);

  return {
    linkId: link.id,
    paymentUrl: link.short_url,
    amount: link.amount,
    currency: link.currency,
  };
};

const fetchPaymentLinkStatus = async ({ config, secrets, linkId }) => {
  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: secrets.keySecret,
  });

  const link = await razorpay.paymentLink.fetch(linkId);
  const firstPayment = Array.isArray(link?.payments) ? link.payments[0] : null;
  const paymentId = firstPayment?.payment_id || '';

  if (link?.status === 'paid') {
    return { status: 'PAID', paymentId };
  }
  if (link?.status === 'expired' || link?.status === 'cancelled') {
    return { status: 'FAILED', paymentId };
  }
  return { status: 'CREATED', paymentId };
};

module.exports = {
  provider: 'razorpay',
  isConfigured,
  getDecryptedSecrets,
  createOrder,
  createPaymentLink,
  fetchPaymentLinkStatus,
  verifyPayment,
  refundPayment,
  parseWebhook,
};
