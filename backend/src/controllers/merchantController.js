const MerchantConfig = require('../models/MerchantConfig');
const Transaction = require('../models/Transaction');
const { encrypt, generateApiKey } = require('../utils/crypto');
const { getGatewayAdapter, SUPPORTED_PROVIDERS } = require('../services/gateways');
const { getCache, setCache, deleteCache, deleteCacheByPattern } = require('../config/redis');
const { syncTransactionToSheet } = require('../services/googleSheetsService');

const getConfiguredProviders = (config) => ({
  razorpay: getGatewayAdapter('razorpay').isConfigured(config),
  cashfree: getGatewayAdapter('cashfree').isConfigured(config),
  stripe: getGatewayAdapter('stripe').isConfigured(config),
});

const formatConfigResponse = (config) => ({
  activeProvider: config.activeProvider || 'razorpay',
  configuredProviders: getConfiguredProviders(config),
  razorpayKeyId: config.razorpayKeyId,
  hasRazorpaySecret: Boolean(config.razorpayKeySecretEncrypted),
  hasWebhookSecret: Boolean(config.webhookSecretEncrypted),
  cashfreeAppId: config.cashfreeAppId,
  cashfreeEnv: config.cashfreeEnv || 'SANDBOX',
  hasCashfreeSecret: Boolean(config.cashfreeSecretKeyEncrypted),
  hasCashfreeWebhookSecret: Boolean(config.cashfreeWebhookSecretEncrypted),
  stripePublishableKey: config.stripePublishableKey,
  hasStripeSecret: Boolean(config.stripeSecretKeyEncrypted),
  hasStripeWebhookSecret: Boolean(config.stripeWebhookSecretEncrypted),
  publicKey: config.publicKey,
  secretKey: config.secretKey,
  allowedDomains: config.allowedDomains,
  businessName: config.businessName,
  isConfigured: config.isConfigured,
  updatedAt: config.updatedAt,
});

exports.getConfig = async (req, res) => {
  try {
    const cacheKey = `merchant:${req.user._id}:config`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ success: true, config: cached, cached: true });
    }

    let config = await MerchantConfig.findOne({ user: req.user._id });

    if (!config) {
      config = await MerchantConfig.create({
        user: req.user._id,
        publicKey: generateApiKey('pk_live'),
        secretKey: generateApiKey('sk_live'),
        businessName: req.user.companyName,
      });
    }

    const formatted = formatConfigResponse(config);
    await setCache(cacheKey, formatted, 60);

    res.json({
      success: true,
      config: formatted,
    });
  } catch (error) {
    console.error('Get config error:', error);
    res.status(500).json({ success: false, message: 'Failed to load configuration.' });
  }
};

exports.saveConfig = async (req, res) => {
  try {
    const {
      activeProvider,
      razorpayKeyId,
      razorpayKeySecret,
      webhookSecret,
      cashfreeAppId,
      cashfreeSecretKey,
      cashfreeWebhookSecret,
      cashfreeEnv,
      stripePublishableKey,
      stripeSecretKey,
      stripeWebhookSecret,
      allowedDomains,
      businessName,
    } = req.body;

    const config = await MerchantConfig.findOne({ user: req.user._id });
    if (!config) {
      return res.status(404).json({ success: false, message: 'Config not found.' });
    }

    if (activeProvider && SUPPORTED_PROVIDERS.includes(activeProvider)) {
      config.activeProvider = activeProvider;
    }

    if (razorpayKeyId !== undefined) config.razorpayKeyId = razorpayKeyId.trim();
    if (razorpayKeySecret && razorpayKeySecret.trim()) {
      config.razorpayKeySecretEncrypted = encrypt(razorpayKeySecret.trim());
    }
    if (webhookSecret && webhookSecret.trim()) {
      config.webhookSecretEncrypted = encrypt(webhookSecret.trim());
    }

    if (cashfreeAppId !== undefined) config.cashfreeAppId = cashfreeAppId.trim();
    if (cashfreeEnv && ['SANDBOX', 'PRODUCTION'].includes(cashfreeEnv)) {
      config.cashfreeEnv = cashfreeEnv;
    }
    if (cashfreeSecretKey && cashfreeSecretKey.trim()) {
      config.cashfreeSecretKeyEncrypted = encrypt(cashfreeSecretKey.trim());
    }
    if (cashfreeWebhookSecret && cashfreeWebhookSecret.trim()) {
      config.cashfreeWebhookSecretEncrypted = encrypt(cashfreeWebhookSecret.trim());
    }

    if (stripePublishableKey !== undefined) {
      config.stripePublishableKey = stripePublishableKey.trim();
    }
    if (stripeSecretKey && stripeSecretKey.trim()) {
      config.stripeSecretKeyEncrypted = encrypt(stripeSecretKey.trim());
    }
    if (stripeWebhookSecret && stripeWebhookSecret.trim()) {
      config.stripeWebhookSecretEncrypted = encrypt(stripeWebhookSecret.trim());
    }

    if (Array.isArray(allowedDomains)) {
      config.allowedDomains = allowedDomains.map((d) => d.trim()).filter(Boolean);
    }
    if (businessName !== undefined) {
      config.businessName = businessName.trim();
    }

    const activeAdapter = getGatewayAdapter(config.activeProvider || 'razorpay');
    config.isConfigured = activeAdapter.isConfigured(config);

    await config.save();
    await deleteCache(`merchant:${req.user._id}:config`, `merchant:${req.user._id}:stats`);

    res.json({
      success: true,
      message: 'Payment gateway credentials saved securely.',
      config: formatConfigResponse(config),
    });
  } catch (error) {
    console.error('Save config error:', error);
    res.status(500).json({ success: false, message: 'Failed to save credentials.' });
  }
};

exports.regenerateKeys = async (req, res) => {
  try {
    const config = await MerchantConfig.findOne({ user: req.user._id });
    if (!config) {
      return res.status(404).json({ success: false, message: 'Config not found.' });
    }

    config.publicKey = generateApiKey('pk_live');
    config.secretKey = generateApiKey('sk_live');
    await config.save();
    await deleteCacheByPattern(`merchant:${req.user._id}:*`);

    res.json({
      success: true,
      message: 'API keys regenerated.',
      publicKey: config.publicKey,
      secretKey: config.secretKey,
    });
  } catch (error) {
    console.error('Regenerate keys error:', error);
    res.status(500).json({ success: false, message: 'Failed to regenerate keys.' });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const cacheKey = `merchant:${userId}:stats`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ success: true, ...cached, cached: true });
    }

    const [statsResult, recentTransactions, config] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
      MerchantConfig.findOne({ user: userId }).lean(),
    ]);

    let totalVolumePaise = 0;
    let paidCount = 0;
    let totalOrders = 0;
    let failedCount = 0;

    for (const item of statsResult) {
      totalOrders += item.count;
      if (item._id === 'PAID') {
        paidCount = item.count;
        totalVolumePaise = item.totalAmount;
      } else if (item._id === 'FAILED') {
        failedCount = item.count;
      }
    }

    const configuredProviders = config
      ? getConfiguredProviders(config)
      : { razorpay: false, cashfree: false, stripe: false };
    const activeGateways = Object.entries(configuredProviders)
      .filter(([, enabled]) => enabled)
      .map(([name]) => name);

    const payload = {
      stats: {
        totalVolumeInr: (totalVolumePaise / 100).toFixed(2),
        paidCount,
        totalOrders,
        failedCount,
        isConfigured: activeGateways.length > 0 || Boolean(config?.isConfigured),
        activeProvider: config?.activeProvider || 'razorpay',
        configuredProviders,
        activeGateways,
        publicKey: config?.publicKey || '',
      },
      recentTransactions,
    };

    await setCache(cacheKey, payload, 30);

    res.json({
      success: true,
      ...payload,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard stats.' });
  }
};

exports.getTransactions = async (req, res) => {
  try {
    const { status, search, provider } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filter = { user: req.user._id };

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    if (provider && provider !== 'ALL') {
      filter.provider = provider;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { providerOrderId: regex },
        { providerPaymentId: regex },
        { razorpayOrderId: regex },
        { razorpayPaymentId: regex },
        { receipt: regex },
        { customerEmail: regex },
      ];
    }

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      success: true,
      transactions,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to load transactions.' });
  }
};

exports.createPaymentLink = async (req, res) => {
  try {
    const {
      provider: requestedProvider,
      amount,
      currency = 'INR',
      description,
      customerEmail,
      customerPhone,
      returnUrl,
    } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive amount is required.',
      });
    }

    const config = await MerchantConfig.findOne({ user: req.user._id });
    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Merchant configuration not found.',
      });
    }

    const provider = String(requestedProvider || config.activeProvider || 'razorpay').toLowerCase();
    const adapter = getGatewayAdapter(provider);

    if (!adapter.isConfigured(config)) {
      return res.status(400).json({
        success: false,
        message: `${provider} credentials are not configured yet. Please save them in Credentials.`,
      });
    }

    const secrets = adapter.getDecryptedSecrets(config);
    const amountInSubunits = Math.round(Number(amount) * 100);

    const linkResult = await adapter.createPaymentLink({
      config,
      secrets,
      amountInSubunits,
      currency,
      description,
      customerEmail,
      customerPhone,
      returnUrl,
    });

    await Transaction.create({
      user: req.user._id,
      provider,
      providerOrderId: linkResult.linkId,
      razorpayOrderId: provider === 'razorpay' ? linkResult.linkId : '',
      amount: linkResult.amount,
      currency: linkResult.currency,
      receipt: linkResult.linkId,
      status: 'CREATED',
      customerEmail: customerEmail || '',
      notes: { type: 'PAYMENT_LINK', description: description || '', url: linkResult.paymentUrl },
    });

    await deleteCache(`merchant:${req.user._id}:stats`);

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(
      linkResult.paymentUrl
    )}`;

    res.status(201).json({
      success: true,
      provider,
      linkId: linkResult.linkId,
      paymentUrl: linkResult.paymentUrl,
      qrCodeUrl,
      amount: linkResult.amount,
      currency: linkResult.currency,
    });
  } catch (error) {
    console.error('Create payment link error:', error);
    const status = error?.statusCode || 500;
    const rawMsg =
      error?.error?.description || error.message || 'Failed to generate payment link.';
    res.status(status).json({
      success: false,
      message: rawMsg,
    });
  }
};

exports.syncPaymentLinks = async (req, res) => {
  try {
    const config = await MerchantConfig.findOne({ user: req.user._id });
    if (!config) {
      return res.status(404).json({ success: false, message: 'Merchant config not found.' });
    }

    const pendingLinks = await Transaction.find({
      user: req.user._id,
      status: 'CREATED',
      $or: [{ 'notes.type': 'PAYMENT_LINK' }, { providerOrderId: /^plink_/ }],
    }).limit(25);

    let updatedCount = 0;

    for (const tx of pendingLinks) {
      const provider = tx.provider || 'razorpay';
      const adapter = getGatewayAdapter(provider);
      if (!adapter.fetchPaymentLinkStatus || !adapter.isConfigured(config)) continue;

      try {
        const secrets = adapter.getDecryptedSecrets(config);
        const result = await adapter.fetchPaymentLinkStatus({
          config,
          secrets,
          linkId: tx.providerOrderId || tx.razorpayOrderId,
        });

        if (result.status !== 'CREATED' || (result.paymentId && !tx.providerPaymentId)) {
          tx.status = result.status;
          if (result.paymentId) {
            tx.providerPaymentId = result.paymentId;
            if (provider === 'razorpay') tx.razorpayPaymentId = result.paymentId;
          }
          await tx.save();
          syncTransactionToSheet(req.user._id, tx).catch(() => {});
          updatedCount += 1;
        }
      } catch (err) {
        console.warn(`Sync link ${tx.providerOrderId} skipped:`, err.message);
      }
    }

    if (updatedCount > 0) {
      await deleteCache(`merchant:${req.user._id}:stats`);
    }

    res.json({
      success: true,
      checked: pendingLinks.length,
      updated: updatedCount,
    });
  } catch (error) {
    console.error('Sync payment links error:', error);
    res.status(500).json({ success: false, message: 'Failed to sync payment links.' });
  }
};
