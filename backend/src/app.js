const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const merchantRoutes = require('./routes/merchantRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

app.use(helmet());
app.use(morgan('dev'));
app.use(cookieParser());
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf.toString();
    },
  })
);

const dashboardCors = cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
});

// Public gateway APIs allow any origin (protected via x-public-key / allowedDomains)
const gatewayCors = cors({
  origin: '*',
  methods: ['POST', 'GET', 'OPTIONS'],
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
  res.json({ status: 'ok', service: 'FluxPay Multi-Tenant Payment Gateway' });
});

app.use('/api/auth', dashboardCors, authRoutes);
app.use('/api/merchant', dashboardCors, merchantRoutes);
app.use('/api/v1', gatewayCors, paymentRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;
