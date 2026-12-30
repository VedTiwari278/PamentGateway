const MerchantConfig = require('../models/MerchantConfig');
const { getGatewayAdapter, SUPPORTED_PROVIDERS } = require('../services/gateways');

const authenticateGateway = (requireSecretKey = false, requireGatewayConfigured = true) => {
  return async (req, res, next) => {
    try {
      const publicKey = req.headers['x-public-key'];
      const secretKey = req.headers['x-secret-key'];

      if (requireSecretKey && !secretKey) {
        return res.status(401).json({
          success: false,
          message: 'x-secret-key header is required for this operation.',
        });
      }

      if (!publicKey && !secretKey) {
        return res.status(401).json({
          success: false,
          message: 'Missing x-public-key or x-secret-key header.',
        });
      }

      const query = secretKey ? { secretKey } : { publicKey };
      const config = await MerchantConfig.findOne(query);

      if (!config) {
        return res.status(401).json({
          success: false,
          message: 'Invalid API key.',
        });
      }

      if (!requireGatewayConfigured) {
        req.merchantConfig = config;
        return next();
      }

      const requestedProvider =
        req.body?.provider || req.headers['x-gateway-provider'] || config.activeProvider || 'razorpay';
      const provider = String(requestedProvider).toLowerCase();

      if (!SUPPORTED_PROVIDERS.includes(provider)) {
        return res.status(400).json({
          success: false,
          message: `Unsupported payment provider "${provider}". Supported: ${SUPPORTED_PROVIDERS.join(', ')}.`,
        });
      }

      const adapter = getGatewayAdapter(provider);

      if (!adapter.isConfigured(config)) {
        return res.status(400).json({
          success: false,
          message: `Merchant ${provider} credentials are not configured yet.`,
        });
      }

      // Optional domain allowlist check for browser requests using public key
      if (!secretKey && config.allowedDomains && config.allowedDomains.length > 0) {
        const origin = req.headers.origin || '';
        const isAllowed = config.allowedDomains.some((domain) =>
          origin.toLowerCase().includes(domain.toLowerCase())
        );
        if (origin && !isAllowed) {
          return res.status(403).json({
            success: false,
            message: `Origin ${origin} is not in allowed domains.`,
          });
        }
      }

      const secrets = adapter.getDecryptedSecrets(config);
      req.merchantConfig = config;
      req.gatewayProvider = provider;
      req.gatewayAdapter = adapter;
      req.gatewaySecrets = secrets;
      req.decryptedSecret = secrets.keySecret || secrets.secretKey || '';
      next();
    } catch (error) {
      console.error('Gateway auth error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to authenticate gateway request.',
      });
    }
  };
};

module.exports = { authenticateGateway };
