const razorpayAdapter = require('./razorpayAdapter');
const cashfreeAdapter = require('./cashfreeAdapter');
const stripeAdapter = require('./stripeAdapter');

const ADAPTERS = {
  razorpay: razorpayAdapter,
  cashfree: cashfreeAdapter,
  stripe: stripeAdapter,
};

const SUPPORTED_PROVIDERS = Object.keys(ADAPTERS);

const getGatewayAdapter = (provider = 'razorpay') => {
  const key = String(provider || 'razorpay').toLowerCase();
  const adapter = ADAPTERS[key];
  if (!adapter) {
    const err = new Error(`Unsupported payment gateway provider: ${provider}`);
    err.statusCode = 400;
    throw err;
  }
  return adapter;
};

module.exports = {
  getGatewayAdapter,
  SUPPORTED_PROVIDERS,
};
