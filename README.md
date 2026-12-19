# FluxPay — Multi-Tenant, Multi-Gateway Payment Infrastructure (MERN)

A complete **Multi-Tenant Payment Gateway SaaS** built with **MongoDB, Express, React, and Node.js**, supporting **Razorpay**, **Cashfree**, and **Stripe** behind a single unified API, with HTTP-only cookie authentication, strict per-tenant isolation, and AES-256-GCM encrypted credential storage.

---

## Project Structure

```text
PaymentGateway/
├── backend/
│   └── src/
│       ├── controllers/       # authController, merchantController, paymentController
│       ├── middleware/        # authMiddleware (JWT cookie), apiKeyMiddleware (x-public-key / x-secret-key)
│       ├── models/            # User, MerchantConfig, Transaction
│       ├── routes/            # /api/auth, /api/merchant, /api/v1
│       └── services/gateways/ # razorpayAdapter, cashfreeAdapter, stripeAdapter
└── frontend/                  # React + Vite + React Router + Multi-Gateway Dashboard & Docs
```

---

## Quick Start

### 1. Backend
```bash
cd backend
npm install
# Configure MONGO_URI, JWT_SECRET, ENCRYPTION_KEY (32-byte hex/string), CLIENT_URL in .env
npm run dev
```
Backend runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## Dashboard & Gateway Settings (Frontend Setup)

1. Sign up / Sign in and open **Credentials** (`/credentials`).
2. Select your **Active Payment Gateway** (`Razorpay`, `Cashfree`, or `Stripe`) and enter its credentials:
   - **Razorpay**:
     - `Razorpay Key ID` (`rzp_test_...` / `rzp_live_...`)
     - `Razorpay Key Secret`
     - `Razorpay Webhook Secret` (optional)
   - **Cashfree**:
     - `Cashfree Environment` (`SANDBOX` or `PRODUCTION`)
     - `Cashfree App ID` (Client ID)
     - `Cashfree Secret Key`
     - `Cashfree Webhook Secret` (optional — defaults to Secret Key if omitted)
   - **Stripe**:
     - `Stripe Publishable Key` (`pk_test_...` / `pk_live_...`)
     - `Stripe Secret Key` (`sk_test_...` / `sk_live_...`)
     - `Stripe Webhook Signing Secret` (`whsec_...`, optional)
3. **Allowed Frontend Domains (Optional)**:
   - Comma-separated list of domains allowed to call `/api/v1/create-order` and `/api/v1/verify` using your `x-public-key` (e.g. `watsalead.in, localhost:5173`).
   - Leave empty during local testing to allow requests from any origin.
4. Copy your **FluxPay Keys**:
   - `x-public-key` (`pk_live_...`): Safe for frontend/browser calls (`create-order`, `verify`).
   - `x-secret-key` (`sk_live_...`): **Server-to-server only** (for `/refund`). Never expose in browser code.

---

## Unified Payment API Reference (`/api/v1`)

Base URL: `http://localhost:5000/api/v1`

You can select the gateway per request via `provider` in the JSON body (or `x-gateway-provider` header). If omitted, FluxPay uses the `activeProvider` configured in your Dashboard.

### 1. Create Order
`POST /api/v1/create-order`

**Headers:**
```http
Content-Type: application/json
x-public-key: pk_live_your_public_key
```

**Body:**
```json
{
  "provider": "razorpay",
  "amount": 499,
  "currency": "INR",
  "receipt": "order_1001",
  "customerEmail": "customer@example.com",
  "customerPhone": "9999999999",
  "returnUrl": "https://yoursite.com/payment-status"
}
```
> `amount` is in major units (e.g. `499` = ₹499.00). FluxPay converts it to subunits (paise/cents).

**Response (per provider):**
- **Razorpay**: `{ success, provider: "razorpay", orderId, amount, currency, businessName, razorpayKeyId }`
- **Cashfree**: `{ success, provider: "cashfree", orderId, amount, currency, businessName, paymentSessionId, environment }`
- **Stripe**: `{ success, provider: "stripe", orderId, amount, currency, businessName, clientSecret, publishableKey }`

---

### 2. Verify Payment
`POST /api/v1/verify`

**Headers:**
```http
Content-Type: application/json
x-public-key: pk_live_your_public_key
```

**Body by Provider:**
- **Razorpay**:
  ```json
  {
    "provider": "razorpay",
    "razorpay_order_id": "order_xxx",
    "razorpay_payment_id": "pay_xxx",
    "razorpay_signature": "sig_xxx"
  }
  ```
- **Cashfree**:
  ```json
  {
    "provider": "cashfree",
    "orderId": "order_1001"
  }
  ```
- **Stripe**:
  ```json
  {
    "provider": "stripe",
    "paymentIntentId": "pi_xxx"
  }
  ```

**Response:**
```json
{
  "success": true,
  "verified": true,
  "provider": "razorpay",
  "orderId": "...",
  "paymentId": "...",
  "status": "PAID"
}
```

---

### 3. Refund Payment (Server-to-Server Only)
`POST /api/v1/refund`

**Headers:**
```http
Content-Type: application/json
x-secret-key: sk_live_your_secret_key
```

**Body by Provider:**
- **Razorpay**: `{ "provider": "razorpay", "paymentId": "pay_xxx", "amount": 499 }` (`amount` optional for full refund)
- **Cashfree**: `{ "provider": "cashfree", "orderId": "order_1001", "amount": 499 }`
- **Stripe**: `{ "provider": "stripe", "orderId": "pi_xxx", "amount": 499 }` (`amount` optional for full refund)

---

### 4. Webhooks
`POST /api/v1/webhook/:publicKey/:provider` (or `POST /api/v1/webhook/:publicKey` with auto-detection)

- **Razorpay**: Add URL `.../api/v1/webhook/<publicKey>/razorpay` in Razorpay Dashboard → Webhooks. Handles `payment.captured`, `payment.failed`, `refund.created`.
- **Cashfree**: Add URL `.../api/v1/webhook/<publicKey>/cashfree` in Cashfree Dashboard → Webhooks. Handles `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, `PAYMENT_USER_DROPPED_WEBHOOK`, `REFUND_STATUS_WEBHOOK`.
- **Stripe**: Add URL `.../api/v1/webhook/<publicKey>/stripe` in Stripe Dashboard → Webhooks. Handles `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`.

---

## Frontend Checkout Integration (Per Gateway)

1. **Razorpay**: Load `<script src="https://checkout.razorpay.com/v1/checkout.js"></script>`, call `/create-order`, open `new window.Razorpay({ key: razorpayKeyId, order_id: orderId, ... })`, and call `/verify` in `handler`.
2. **Cashfree**: Load `<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>`, call `/create-order`, run `window.Cashfree({ mode: environment }).checkout({ paymentSessionId, redirectTarget: "_modal" })`, then call `/verify` with `orderId`.
3. **Stripe**: Load `<script src="https://js.stripe.com/v3/"></script>` (or `@stripe/stripe-js`), call `/create-order` to get `clientSecret` & `publishableKey`, confirm with `stripe.confirmCardPayment(clientSecret, ...)`, then call `/verify` with `paymentIntentId`.
