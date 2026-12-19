const mongoose = require('mongoose');

const merchantConfigSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    activeProvider: {
      type: String,
      enum: ['razorpay', 'cashfree', 'stripe'],
      default: 'razorpay',
    },
    razorpayKeyId: {
      type: String,
      trim: true,
      default: '',
    },
    razorpayKeySecretEncrypted: {
      type: String,
      default: '',
    },
    webhookSecretEncrypted: {
      type: String,
      default: '',
    },
    cashfreeAppId: {
      type: String,
      trim: true,
      default: '',
    },
    cashfreeSecretKeyEncrypted: {
      type: String,
      default: '',
    },
    cashfreeWebhookSecretEncrypted: {
      type: String,
      default: '',
    },
    cashfreeEnv: {
      type: String,
      enum: ['SANDBOX', 'PRODUCTION'],
      default: 'SANDBOX',
    },
    stripePublishableKey: {
      type: String,
      trim: true,
      default: '',
    },
    stripeSecretKeyEncrypted: {
      type: String,
      default: '',
    },
    stripeWebhookSecretEncrypted: {
      type: String,
      default: '',
    },
    publicKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    secretKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    allowedDomains: {
      type: [String],
      default: [],
    },
    businessName: {
      type: String,
      trim: true,
      default: '',
    },
    isConfigured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MerchantConfig', merchantConfigSchema);
