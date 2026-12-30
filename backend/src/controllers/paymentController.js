const MerchantConfig = require('../models/MerchantConfig');
const Transaction = require('../models/Transaction');
const { getGatewayAdapter } = require('../services/gateways');
const { deleteCache } = require('../config/redis');
const { syncTransactionToSheet } = require('../services/googleSheetsService');

exports.createOrder = async (req, res) => {
  try {
    const {
      amount,
      currency = 'INR',
      receipt,
      customerEmail,
      customerPhone,
      returnUrl,
      notes = {},
    } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive amount is required.',
      });
    }

    const amountInSubunits = Math.round(Number(amount) * 100);
    const config = req.merchantConfig;
    const provider = req.gatewayProvider;
    const adapter = req.gatewayAdapter;

    const orderResult = await adapter.createOrder({
      config,
      secrets: req.gatewaySecrets,
      amountInSubunits,
      currency,
      receipt,
      customerEmail,
      customerPhone,
      returnUrl,
      notes,
    });

    await Transaction.create({
      user: config.user,
      provider,
      providerOrderId: orderResult.orderId,
      razorpayOrderId: provider === 'razorpay' ? orderResult.orderId : '',
      amount: orderResult.amount,
      currency: orderResult.currency,
      receipt: orderResult.receipt || '',
      status: 'CREATED',
      customerEmail: customerEmail || '',
      notes,
    });
    await deleteCache(`merchant:${config.user}:stats`);

    res.status(201).json({
      success: true,
      provider,
      orderId: orderResult.orderId,
      amount: orderResult.amount,
      currency: orderResult.currency,
      businessName: config.businessName || 'FluxPay Checkout',
      ...orderResult.clientPayload,
    });
  } catch (error) {
    console.error('Create order error:', error);
    const status = error?.statusCode || 500;
    const rawMsg =
      error?.error?.description || error.message || `Failed to create ${req.gatewayProvider} order.`;
    const message =
      status === 401
        ? `${req.gatewayProvider} authentication failed: Please check your credentials in Credentials.`
        : rawMsg;
    res.status(status).json({
      success: false,
      message,
    });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const result = await req.gatewayAdapter.verifyPayment({
      config: req.merchantConfig,
      secrets: req.gatewaySecrets,
      body: req.body,
    });

    if (!result.validRequest) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: result.message,
      });
    }

    const tx = await Transaction.findOne({
      user: req.merchantConfig.user,
      $or: [{ providerOrderId: result.orderId }, { razorpayOrderId: result.orderId }],
    });

    if (tx) {
      tx.provider = req.gatewayProvider;
      tx.providerOrderId = result.orderId;
      tx.providerPaymentId = result.paymentId || '';
      tx.providerSignature = result.signature || '';
      if (req.gatewayProvider === 'razorpay') {
        tx.razorpayPaymentId = result.paymentId || '';
        tx.razorpaySignature = result.signature || '';
      }
      tx.status = result.status;
      await tx.save();
      await deleteCache(`merchant:${req.merchantConfig.user}:stats`);
      syncTransactionToSheet(req.merchantConfig.user, tx).catch(() => {});
    }

    if (!result.verified) {
      return res.status(400).json({
        success: false,
        verified: false,
        provider: req.gatewayProvider,
        orderId: result.orderId,
        status: result.status,
        message: result.message || 'Payment verification failed.',
      });
    }

    res.json({
      success: true,
      verified: true,
      provider: req.gatewayProvider,
      orderId: result.orderId,
      paymentId: result.paymentId,
      status: 'PAID',
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      verified: false,
      message: error.message || 'Payment verification failed.',
    });
  }
};

exports.refundPayment = async (req, res) => {
  try {
    const { paymentId, orderId, amount } = req.body;

    const refund = await req.gatewayAdapter.refundPayment({
      config: req.merchantConfig,
      secrets: req.gatewaySecrets,
      paymentId,
      orderId,
      amount,
    });

    const matchConditions = [];
    if (orderId) {
      matchConditions.push({ providerOrderId: orderId }, { razorpayOrderId: orderId });
    }
    if (paymentId) {
      matchConditions.push({ providerPaymentId: paymentId }, { razorpayPaymentId: paymentId });
    }

    if (matchConditions.length > 0) {
      await Transaction.findOneAndUpdate(
        { user: req.merchantConfig.user, $or: matchConditions },
        { status: 'REFUNDED' }
      );
    }

    res.json({ success: true, provider: req.gatewayProvider, refund });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error?.error?.description || error.message || 'Refund failed.',
    });
  }
};

const detectWebhookProvider = (req, config) => {
  if (req.params.provider) return req.params.provider.toLowerCase();
  if (req.headers['stripe-signature']) return 'stripe';
  if (req.headers['x-webhook-signature']) return 'cashfree';
  if (req.headers['x-razorpay-signature']) return 'razorpay';
  return config.activeProvider || 'razorpay';
};

exports.handleWebhook = async (req, res) => {
  try {
    const { publicKey } = req.params;
    const config = await MerchantConfig.findOne({ publicKey });

    if (!config) {
      return res.status(404).json({ success: false, message: 'Webhook config not found.' });
    }

    const provider = detectWebhookProvider(req, config);
    const adapter = getGatewayAdapter(provider);
    const secrets = adapter.getDecryptedSecrets(config);

    const parsed = adapter.parseWebhook({
      config,
      secrets,
      headers: req.headers,
      rawBody: req.rawBody,
      body: req.body,
    });

    if (!parsed.configured) {
      return res.status(404).json({
        success: false,
        message: `${provider} webhook secret is not configured.`,
      });
    }

    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    if (parsed.orderId && parsed.nextStatus) {
      const update = {
        status: parsed.nextStatus,
        providerPaymentId: parsed.paymentId || '',
      };
      if (provider === 'razorpay') {
        update.razorpayPaymentId = parsed.paymentId || '';
      }

      await Transaction.findOneAndUpdate(
        {
          user: config.user,
          $or: [{ providerOrderId: parsed.orderId }, { razorpayOrderId: parsed.orderId }],
        },
        update
      );
    }

    res.json({ received: true, provider });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
};
