require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');
const { initRedis } = require('./src/config/redis');

const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'ENCRYPTION_KEY'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key] || !process.env[key].trim());

if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
const ENV = process.env.NODE_ENV || 'development';

initRedis();

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`FluxPay Payment Server [${ENV}] running on port ${PORT}`);
  });
});
