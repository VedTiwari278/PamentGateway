<div align="center">

# ⚡ FluxPay — Multi-Tenant, Multi-Gateway Payment Infrastructure

**One Unified API for Razorpay, Cashfree & Stripe — with AES-256-GCM Vault, Domain Allowlisting & Real-Time Webhooks**

[![Stack](https://img.shields.io/badge/Stack-MERN-0A84FF?style=for-the-badge)](#architecture)
[![Gateways](https://img.shields.io/badge/Gateways-Razorpay%20%7C%20Cashfree%20%7C%20Stripe-30D158?style=for-the-badge)](#supported-gateways)
[![Security](https://img.shields.io/badge/Encryption-AES--256--GCM-BF5AF2?style=for-the-badge)](#security--domain-allowlisting)

---

[Overview](#overview) • [Architecture](#architecture) • [Quick Start](#quick-start) • [Dashboard Setup](#dashboard--frontend-settings) • [API Reference](#unified-api-reference) • [Frontend Code](#frontend-integration-examples) • [Webhooks](#webhooks-setup) • [Project Files](#project-structure)

</div>

---

## Overview

**FluxPay** is a multi-tenant Payment Gateway SaaS built with **MongoDB, Express, React, and Node.js**. Every merchant gets isolated API keys (`x-public-key` & `x-secret-key`), encrypted gateway credentials, a live integration playground, and a unified transaction ledger across **Razorpay**, **Cashfree**, and **Stripe**.

### Supported Gateways

| Gateway | Region / Focus | Order / Session Type | Verification Method | Refund Support |
| :--- | :--- | :--- | :--- | :--- |
| **Razorpay** | India (UPI, Cards, Netbanking) | `orders.create` (`orderId`) | HMAC-SHA256 signature | Full & Partial |
| **Cashfree** | India (PG v3 `2023-08-01`) | `payment_session_id` (`SANDBOX` / `PRODUCTION`) | Order & Payments status check | Full & Partial |
| **Stripe** | Global (Cards, Apple Pay, etc.) | `PaymentIntent` (`clientSecret`) | `paymentIntents.retrieve` | Full & Partial |

---

## Architecture

```mermaid
flowchart LR
    U["Merchant Frontend / Website"] -->|"POST /api/v1/create-order (x-public-key)"| M["apiKeyMiddleware (Domain + Key Check)"]
    M --> C["paymentController"]
    C -->|"provider: razorpay"| R["razorpayAdapter"]
    C -->|"provider: cashfree"| CF["cashfreeAdapter"]
    C -->|"provider: stripe"| S["stripeAdapter"]
    R & CF & S --> DB[("MongoDB: Transaction + Encrypted MerchantConfig")]
    G["Gateway Webhook"] -->|"POST /api/v1/webhook/:publicKey/:provider"| C
```

---

## Quick Start

### 1. Backend Setup

```bash
cd backend
npm install
```

<details>
<summary><strong>Click to view <code>backend/.env</code> configuration</strong></summary>

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/fluxpay
JWT_SECRET=your_super_secret_jwt_key
ENCRYPTION_KEY=your_32_byte_aes_256_encryption_key
CLIENT_URL=http://localhost:5173
```

</details>

```bash
npm run dev
# Server running at http://localhost:5000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# App running at http://localhost:5173
```

---

## Dashboard & Frontend Settings

Once logged in, open **[Credentials](frontend/src/pages/Credentials.jsx)** (`/credentials`) to configure your vault:

1. **Select Active Gateway**: Choose **Razorpay**, **Cashfree**, or **Stripe** (stored in `MerchantConfig.activeProvider`).
2. **Enter Gateway Keys** *(encrypted at rest with AES-256-GCM)*:

| Gateway | Required Fields | Optional Fields |
| :--- | :--- | :--- |
| **Razorpay** | `Razorpay Key ID`, `Razorpay Key Secret` | `Webhook Secret` |
| **Cashfree** | `Environment` (`SANDBOX` / `PRODUCTION`), `App ID`, `Secret Key` | `Webhook Secret` |
| **Stripe** | `Publishable Key`, `Secret Key` | `Webhook Signing Secret` (`whsec_...`) |

### Security & Domain Allowlisting

* **`x-public-key` (`pk_live_...`)**: Safe for frontend/browser calls (`/create-order`, `/verify`).
* **`x-secret-key` (`sk_live_...`)**: **Server-to-server only** (`/refund`). Never expose in client code.
* **Allowed Frontend Domains**: Comma-separated domains (e.g. `watsalead.in, localhost:5173`). When set, browser requests from any other `Origin` are blocked with `403`. Leave empty during local testing to allow all origins.

---

## Unified API Reference

**Base URL:** `http://localhost:5000/api/v1`

> Pass `"provider": "razorpay" | "cashfree" | "stripe"` in the request body (or `x-gateway-provider` header). If omitted, FluxPay uses your Dashboard's `activeProvider`.

| Endpoint | Auth Header | Description |
| :--- | :--- | :--- |
| `POST /api/v1/create-order` | `x-public-key` | Create order / session / PaymentIntent |
| `POST /api/v1/verify` | `x-public-key` | Verify payment signature or gateway status |
| `POST /api/v1/refund` | `x-secret-key` | Trigger full or partial refund (server-only) |
| `POST /api/v1/webhook/:publicKey/:provider` | Gateway Signature | Async payment & refund status updates |

<details>
<summary><strong>1. Create Order — Request & Responses (Razorpay / Cashfree / Stripe)</strong></summary>

**Request (`POST /api/v1/create-order`)**
```bash
curl -X POST http://localhost:5000/api/v1/create-order \
  -H "Content-Type: application/json" \
  -H "x-public-key: pk_live_your_public_key" \
  -d '{
    "provider": "cashfree",
    "amount": 499,
    "currency": "INR",
    "receipt": "order_1001",
    "customerEmail": "customer@example.com",
    "customerPhone": "9999999999"
  }'
```
> `amount` is in major units (`499` = ₹499.00). FluxPay converts it to subunits (paise/cents).

**Responses:**
* **Razorpay:** `{ "success": true, "provider": "razorpay", "orderId": "order_...", "amount": 49900, "currency": "INR", "razorpayKeyId": "rzp_..." }`
* **Cashfree:** `{ "success": true, "provider": "cashfree", "orderId": "order_1001", "amount": 49900, "currency": "INR", "paymentSessionId": "session_...", "environment": "sandbox" }`
* **Stripe:** `{ "success": true, "provider": "stripe", "orderId": "pi_...", "amount": 49900, "currency": "INR", "clientSecret": "pi_..._secret_...", "publishableKey": "pk_test_..." }`

</details>

<details>
<summary><strong>2. Verify Payment — Request Payloads by Gateway</strong></summary>

**Razorpay (`POST /api/v1/verify`)**
```json
{
  "provider": "razorpay",
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "sig_xxx"
}
```

**Cashfree (`POST /api/v1/verify`)**
```json
{
  "provider": "cashfree",
  "orderId": "order_1001"
}
```

**Stripe (`POST /api/v1/verify`)**
```json
{
  "provider": "stripe",
  "paymentIntentId": "pi_xxx"
}
```

</details>

<details>
<summary><strong>3. Refund Payment — Server-to-Server (<code>x-secret-key</code>)</strong></summary>

```bash
curl -X POST http://localhost:5000/api/v1/refund \
  -H "Content-Type: application/json" \
  -H "x-secret-key: sk_live_your_secret_key" \
  -d '{
    "provider": "razorpay",
    "paymentId": "pay_xxx",
    "amount": 499
  }'
```
> For **Cashfree** and **Stripe**, pass `"orderId"` (`cf_...` or `pi_...`). Omit `"amount"` on Razorpay/Stripe for a full refund.

</details>

---

## Frontend Integration Examples

<details>
<summary><strong>Razorpay React Checkout Snippet</strong></summary>

```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```
```jsx
const orderRes = await fetch("http://localhost:5000/api/v1/create-order", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
  body: JSON.stringify({ provider: "razorpay", amount: 499, currency: "INR" }),
});
const orderData = await orderRes.json();

const rzp = new window.Razorpay({
  key: orderData.razorpayKeyId,
  amount: orderData.amount,
  currency: orderData.currency,
  name: orderData.businessName,
  order_id: orderData.orderId,
  handler: async (response) => {
    await fetch("http://localhost:5000/api/v1/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
      body: JSON.stringify({ provider: "razorpay", ...response }),
    });
  },
});
rzp.open();
```

</details>

<details>
<summary><strong>Cashfree React Checkout Snippet</strong></summary>

```html
<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
```
```jsx
const orderRes = await fetch("http://localhost:5000/api/v1/create-order", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
  body: JSON.stringify({ provider: "cashfree", amount: 499, currency: "INR" }),
});
const orderData = await orderRes.json();

const cashfree = window.Cashfree({ mode: orderData.environment });
await cashfree.checkout({
  paymentSessionId: orderData.paymentSessionId,
  redirectTarget: "_modal",
});

await fetch("http://localhost:5000/api/v1/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
  body: JSON.stringify({ provider: "cashfree", orderId: orderData.orderId }),
});
```

</details>

<details>
<summary><strong>Stripe JS Checkout Snippet</strong></summary>

```html
<script src="https://js.stripe.com/v3/"></script>
```
```javascript
const orderRes = await fetch("http://localhost:5000/api/v1/create-order", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
  body: JSON.stringify({ provider: "stripe", amount: 499, currency: "INR" }),
});
const { orderId, clientSecret, publishableKey } = await orderRes.json();

const stripe = window.Stripe(publishableKey);
const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: { card: cardElement },
});

if (!error && paymentIntent.status === "succeeded") {
  await fetch("http://localhost:5000/api/v1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
    body: JSON.stringify({ provider: "stripe", paymentIntentId: orderId }),
  });
}
```

</details>

---

## Webhooks Setup

Configure your webhook URL in each gateway's dashboard as:

```text
https://your-backend-domain.com/api/v1/webhook/<your_public_key>/<provider>
```

| Provider | Signature Header | Handled Events |
| :--- | :--- | :--- |
| **Razorpay** | `x-razorpay-signature` | `payment.captured`, `payment.failed`, `refund.created` |
| **Cashfree** | `x-webhook-signature` + `x-webhook-timestamp` | `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, `PAYMENT_USER_DROPPED_WEBHOOK`, `REFUND_STATUS_WEBHOOK` |
| **Stripe** | `stripe-signature` | `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded` |

---

## Project Structure

| Layer | Key Files |
| :--- | :--- |
| **Gateway Adapters** | [index.js](backend/src/services/gateways/index.js) • [razorpayAdapter.js](backend/src/services/gateways/razorpayAdapter.js) • [cashfreeAdapter.js](backend/src/services/gateways/cashfreeAdapter.js) • [stripeAdapter.js](backend/src/services/gateways/stripeAdapter.js) |
| **Controllers** | [paymentController.js](backend/src/controllers/paymentController.js) • [merchantController.js](backend/src/controllers/merchantController.js) • [authController.js](backend/src/controllers/authController.js) |
| **Middleware & Models** | [apiKeyMiddleware.js](backend/src/middleware/apiKeyMiddleware.js) • [MerchantConfig.js](backend/src/models/MerchantConfig.js) • [Transaction.js](backend/src/models/Transaction.js) |
| **Frontend Pages** | [Dashboard.jsx](frontend/src/pages/Dashboard.jsx) • [Credentials.jsx](frontend/src/pages/Credentials.jsx) • [Transactions.jsx](frontend/src/pages/Transactions.jsx) • [IntegrationGuide.jsx](frontend/src/pages/IntegrationGuide.jsx) |
