const Stripe = require('stripe');
const { decrypt } = require('../../utils/crypto');

const isConfigured = (config) =>
  Boolean(config?.stripePublishableKey && config?.stripeSecretKeyEncrypted);

const getDecryptedSecrets = (config) => ({
  secretKey: config?.stripeSecretKeyEncrypted ? decrypt(config.stripeSecretKeyEncrypted) : '',
  webhookSecret: config?.stripeWebhookSecretEncrypted
    ? decrypt(config.stripeWebhookSecretEncrypted)
    : '',
});

const createOrder = async ({
  config,
  secrets,
  amountInSubunits,
  currency,
  receipt,
  customerEmail,
  notes = {},
}) => {
  const stripe = new Stripe(secrets.secretKey);
  const finalReceipt = receipt || `rcpt_${Date.now()}`;

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInSubunits,
    currency: (currency || 'INR').toLowerCase(),
    receipt_email: customerEmail || undefined,
    metadata: {
      receipt: finalReceipt,
      ...notes,
    },
    automatic_payment_methods: {
      enabled: true,
    },
  });

  return {
    orderId: paymentIntent.id,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency.toUpperCase(),
    receipt: finalReceipt,
    clientPayload: {
      clientSecret: paymentIntent.client_secret,
      publishableKey: config.stripePublishableKey,
    },
  };
};

const verifyPayment = async ({ secrets, body }) => {
  const paymentIntentId = body.paymentIntentId || body.payment_intent || body.orderId;

  if (!paymentIntentId) {
    return {
      validRequest: false,
      verified: false,
      message: 'paymentIntentId is required for Stripe verification.',
    };
  }

  const stripe = new Stripe(secrets.secretKey);
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  const isPaid = paymentIntent.status === 'succeeded';

  return {
    validRequest: true,
    verified: isPaid,
    orderId: paymentIntent.id,
    paymentId: paymentIntent.latest_charge ? String(paymentIntent.latest_charge) : paymentIntent.id,
    signature: '',
    status: isPaid ? 'PAID' : 'FAILED',
    message: isPaid
      ? 'Stripe payment verified.'
      : `Stripe PaymentIntent status is ${paymentIntent.status}.`,
  };
};

const refundPayment = async ({ secrets, paymentId, orderId, amount }) => {
  const targetIntent = orderId || paymentId;
  if (!targetIntent) {
    const err = new Error('orderId (PaymentIntent ID) or paymentId is required for Stripe refund.');
    err.statusCode = 400;
    throw err;
  }

  const stripe = new Stripe(secrets.secretKey);
  const payload = targetIntent.startsWith('pi_')
    ? { payment_intent: targetIntent }
    : { charge: targetIntent };

  if (amount) {
    payload.amount = Math.round(Number(amount) * 100);
  }

  return stripe.refunds.create(payload);
};

const parseWebhook = ({ secrets, headers, rawBody }) => {
  if (!secrets.webhookSecret || !secrets.secretKey) {
    return { configured: false, valid: false };
  }

  const signature = headers['stripe-signature'];
  if (!signature) {
    return { configured: true, valid: false };
  }

  try {
    const stripe = new Stripe(secrets.secretKey);
    const event = stripe.webhooks.constructEvent(rawBody, signature, secrets.webhookSecret);

    const obj = event.data?.object || {};
    let orderId = '';
    let paymentId = '';
    let nextStatus = null;

    if (event.type === 'payment_intent.succeeded') {
      orderId = obj.id || '';
      paymentId = obj.latest_charge ? String(obj.latest_charge) : obj.id || '';
      nextStatus = 'PAID';
    } else if (event.type === 'payment_intent.payment_failed') {
      orderId = obj.id || '';
      nextStatus = 'FAILED';
    } else if (event.type === 'charge.refunded') {
      orderId = obj.payment_intent || '';
      paymentId = obj.id || '';
      nextStatus = 'REFUNDED';
    }

    return {
      configured: true,
      valid: true,
      orderId,
      paymentId,
      nextStatus,
    };
  } catch {
    return { configured: true, valid: false };
  }
};

const createPaymentLink = async ({
  config,
  secrets,
  amountInSubunits,
  currency = 'INR',
  description,
  customerEmail,
  returnUrl,
}) => {
  const stripe = new Stripe(secrets.secretKey);
  const baseSuccessUrl = returnUrl || process.env.CLIENT_URL?.split(',')[0]?.trim() || 'http://localhost:5173';

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: customerEmail || undefined,
    line_items: [
      {
        price_data: {
          currency: (currency || 'INR').toLowerCase(),
          unit_amount: amountInSubunits,
          product_data: {
            name: description || `${config.businessName || 'FluxPay'} Payment`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${baseSuccessUrl.replace(/\/+$/, '')}/transactions`,
    cancel_url: `${baseSuccessUrl.replace(/\/+$/, '')}/payment-links`,
  });

  return {
    linkId: session.id,
    paymentUrl: session.url,
    amount: amountInSubunits,
    currency: (currency || 'INR').toUpperCase(),
  };
};

module.exports = {
  provider: 'stripe',
  isConfigured,
  getDecryptedSecrets,
  createOrder,
  createPaymentLink,
  verifyPayment,
  refundPayment,
  parseWebhook,
};
