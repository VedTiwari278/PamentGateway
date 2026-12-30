const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const merchantRoutes = require('./routes/merchantRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const integrationRoutes = require('./routes/integrationRoutes');
const sheetApiRoutes = require('./routes/sheetApiRoutes');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Trust reverse proxy (Render, Railway, Nginx, Cloudflare) for secure cookies & IP
app.set('trust proxy', 1);

app.use(helmet());
app.use(morgan(isProd ? 'combined' : 'dev'));
app.use(cookieParser());
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf.toString();
    },
  })
);

const allowedClientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const dashboardCors = cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedClientOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
});

// Public gateway APIs allow any origin (protected via x-public-key / allowedDomains)
const gatewayCors = cors({
  origin: '*',
  methods: ['POST', 'GET', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'x-public-key',
    'x-secret-key',
    'x-gateway-provider',
    'x-razorpay-signature',
    'stripe-signature',
    'x-webhook-signature',
    'x-webhook-timestamp',
  ],
});

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    env: process.env.NODE_ENV || 'development',
    service: 'FluxPay Multi-Tenant Payment Gateway',
  });
});

app.use('/api/auth', dashboardCors, authRoutes);
app.use('/api/merchant', dashboardCors, merchantRoutes);
app.use('/api/integrations', dashboardCors, integrationRoutes);
app.use('/api/v1/sheets', gatewayCors, sheetApiRoutes);
app.use('/api/v1', gatewayCors, paymentRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;
