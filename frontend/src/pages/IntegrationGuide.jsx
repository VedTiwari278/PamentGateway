import { useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_ORIGIN } from '../api/client';
import Card from '../components/common/Card';
import CodeBlock from '../components/common/CodeBlock';
import Button from '../components/common/Button';
import Input from '../components/common/Input';

function loadScript(src, globalCheck) {
  return new Promise((resolve) => {
    if (globalCheck()) return resolve(true);
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const GATEWAY_TABS = [
  { id: 'razorpay', label: 'Razorpay' },
  { id: 'cashfree', label: 'Cashfree' },
  { id: 'stripe', label: 'Stripe' },
];

export default function IntegrationGuide() {
  const { user } = useAuth();
  const loaderData = useLoaderData();
  const publicKey = loaderData?.publicKey || 'pk_live_your_public_key';
  const [provider, setProvider] = useState(loaderData?.activeProvider || 'razorpay');

  const [testAmount, setTestAmount] = useState('100');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState('');

  const apiOrigin = API_ORIGIN || window.location.origin.replace('5173', '5000');
  const apiBase = `${apiOrigin}/api/v1`;

  const handleTestCheckout = async () => {
    setTesting(true);
    setTestResult('');
    try {
      const orderRes = await fetch(`${apiBase}/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-public-key': publicKey,
        },
        body: JSON.stringify({
          provider,
          amount: Number(testAmount),
          currency: 'INR',
          receipt: `test_${Date.now()}`,
        }),
      });
      const orderData = await orderRes.json();

      if (!orderData.success) {
        setTestResult(`Error: ${orderData.message}`);
        setTesting(false);
        return;
      }

      if (provider === 'razorpay') {
        const loaded = await loadScript(
          'https://checkout.razorpay.com/v1/checkout.js',
          () => Boolean(window.Razorpay)
        );
        if (!loaded) {
          setTestResult('Failed to load Razorpay checkout.js');
          setTesting(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: orderData.razorpayKeyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: orderData.businessName,
          order_id: orderData.orderId,
          handler: async (response) => {
            const verifyRes = await fetch(`${apiBase}/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-public-key': publicKey,
              },
              body: JSON.stringify({ provider: 'razorpay', ...response }),
            });
            const verifyData = await verifyRes.json();
            setTestResult(
              verifyData.verified
                ? `Payment Verified! Payment ID: ${verifyData.paymentId}`
                : `Verification failed: ${verifyData.message}`
            );
          },
        });
        rzp.open();
      } else if (provider === 'cashfree') {
        if (!orderData.paymentSessionId) {
          setTestResult(
            `Error: paymentSessionId missing from server response (provider: ${
              orderData.provider || 'legacy/unknown'
            }). Please restart the backend server and verify your Cashfree Sandbox credentials.`
          );
          setTesting(false);
          return;
        }
        const loaded = await loadScript(
          'https://sdk.cashfree.com/js/v3/cashfree.js',
          () => Boolean(window.Cashfree)
        );
        if (!loaded) {
          setTestResult('Failed to load Cashfree JS SDK');
          setTesting(false);
          return;
        }
        const cashfree = window.Cashfree({ mode: orderData.environment || 'sandbox' });
        const result = await cashfree.checkout({
          paymentSessionId: orderData.paymentSessionId,
          redirectTarget: '_modal',
        });
        if (result.error) {
          setTestResult(`Cashfree error: ${result.error.message}`);
        } else {
          const verifyRes = await fetch(`${apiBase}/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-public-key': publicKey,
            },
            body: JSON.stringify({ provider: 'cashfree', orderId: orderData.orderId }),
          });
          const verifyData = await verifyRes.json();
          setTestResult(
            verifyData.verified
              ? `Payment Verified! Payment ID: ${verifyData.paymentId}`
              : `Verification status: ${verifyData.message}`
          );
        }
      } else {
        setTestResult(
          `Stripe PaymentIntent created (${orderData.orderId}). Use clientSecret with Stripe Elements to complete card payment.`
        );
      }
    } catch (err) {
      setTestResult(`Error: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  const snippets = {
    razorpay: {
      html: `<!-- Add inside <head> or before closing </body> of your index.html -->\n<script src="https://checkout.razorpay.com/v1/checkout.js"></script>`,
      react: `import { useState } from "react";

const FLUXPAY_URL = "${apiBase}";
const PUBLIC_KEY = "${publicKey}";

export default function PayButton({ amount = 499 }) {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      const orderRes = await fetch(\`\${FLUXPAY_URL}/create-order\`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
        body: JSON.stringify({ provider: "razorpay", amount, currency: "INR" })
      });
      const orderData = await orderRes.json();
      if (!orderData.success) throw new Error(orderData.message);

      const rzp = new window.Razorpay({
        key: orderData.razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: orderData.businessName,
        order_id: orderData.orderId,
        handler: async (response) => {
          const verifyRes = await fetch(\`\${FLUXPAY_URL}/verify\`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
            body: JSON.stringify({ provider: "razorpay", ...response })
          });
          const result = await verifyRes.json();
          alert(result.verified ? "Paid: " + result.paymentId : "Verification failed");
        }
      });
      rzp.open();
    } finally {
      setLoading(false);
    }
  };

  return <button onClick={handlePay} disabled={loading}>Pay ₹{amount}</button>;
}`,
      refund: `// Server-to-server refund (Razorpay)
await fetch("${apiBase}/refund", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-secret-key": "sk_live_your_secret_key" },
  body: JSON.stringify({ provider: "razorpay", paymentId: "pay_xxxx", amount: 499 })
});`,
    },
    cashfree: {
      html: `<!-- Add inside <head> or before closing </body> of your index.html -->\n<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>`,
      react: `import { useState } from "react";

const FLUXPAY_URL = "${apiBase}";
const PUBLIC_KEY = "${publicKey}";

export default function PayButton({ amount = 499 }) {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      const orderRes = await fetch(\`\${FLUXPAY_URL}/create-order\`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
        body: JSON.stringify({ provider: "cashfree", amount, currency: "INR" })
      });
      const orderData = await orderRes.json();
      if (!orderData.success) throw new Error(orderData.message);

      const cashfree = window.Cashfree({ mode: orderData.environment });
      await cashfree.checkout({
        paymentSessionId: orderData.paymentSessionId,
        redirectTarget: "_modal"
      });

      const verifyRes = await fetch(\`\${FLUXPAY_URL}/verify\`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-public-key": PUBLIC_KEY },
        body: JSON.stringify({ provider: "cashfree", orderId: orderData.orderId })
      });
      const result = await verifyRes.json();
      alert(result.verified ? "Paid: " + result.paymentId : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return <button onClick={handlePay} disabled={loading}>Pay ₹{amount}</button>;
}`,
      refund: `// Server-to-server refund (Cashfree)
await fetch("${apiBase}/refund", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-secret-key": "sk_live_your_secret_key" },
  body: JSON.stringify({ provider: "cashfree", orderId: "cf_xxxx", amount: 499 })
});`,
    },
    stripe: {
      html: `<!-- Add inside <head> of your index.html (or npm install @stripe/stripe-js) -->\n<script src="https://js.stripe.com/v3/"></script>`,
      react: `// 1. Create PaymentIntent via FluxPay
const orderRes = await fetch("${apiBase}/create-order", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-public-key": "${publicKey}" },
  body: JSON.stringify({ provider: "stripe", amount: 499, currency: "INR" })
});
const { orderId, clientSecret, publishableKey } = await orderRes.json();

// 2. Confirm payment with Stripe.js
const stripe = window.Stripe(publishableKey);
const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: { card: cardElement }
});

// 3. Verify on FluxPay
if (!error && paymentIntent.status === "succeeded") {
  const verifyRes = await fetch("${apiBase}/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-public-key": "${publicKey}" },
    body: JSON.stringify({ provider: "stripe", paymentIntentId: orderId })
  });
  const result = await verifyRes.json();
}`,
      refund: `// Server-to-server refund (Stripe)
await fetch("${apiBase}/refund", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-secret-key": "sk_live_your_secret_key" },
  body: JSON.stringify({ provider: "stripe", orderId: "pi_xxxx", amount: 499 })
});`,
    },
  };

  const currentSnippet = snippets[provider];

  return (
    <div className="container" style={{ padding: '36px 32px 72px' }}>
      <div style={{ marginBottom: '22px' }}>
        <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-blue)' }}>
          MULTI-GATEWAY INTEGRATION GUIDE
        </p>
        <h1 className="section-title" style={{ marginTop: '4px' }}>
          Integrate Payments in 3 Steps
        </h1>
        <p className="subtitle" style={{ marginTop: '6px' }}>
          Switch between Razorpay, Cashfree, and Stripe using the same FluxPay API and{' '}
          <span className="mono">x-public-key</span>.
        </p>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '22px', flexWrap: 'wrap' }}>
        {GATEWAY_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setProvider(tab.id);
              setTestResult('');
            }}
            className={`btn btn-sm ${provider === tab.id ? 'btn-dark' : 'btn-secondary'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Card>
          <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
            Frontend &amp; Dashboard Settings Checklist
          </h2>
          <ul
            style={{
              paddingLeft: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '13.5px',
              color: 'var(--text-secondary)',
            }}
          >
            <li>
              <strong>1. Configure Gateway Keys:</strong> Go to <strong>Credentials</strong>, pick{' '}
              <strong>Razorpay</strong>, <strong>Cashfree</strong>, or <strong>Stripe</strong>, and save
              your API keys (encrypted with AES-256-GCM).
            </li>
            <li>
              <strong>2. Allowed Frontend Domains:</strong> Add your production domain (e.g.{' '}
              <span className="mono">watsalead.in</span>) to restrict <span className="mono">x-public-key</span>{' '}
              calls, or leave empty during local testing.
            </li>
            <li>
              <strong>3. Switching Gateways:</strong> Pass{' '}
              <span className="mono">&quot;provider&quot;: &quot;{provider}&quot;</span> in the request body
              (or <span className="mono">x-gateway-provider</span> header) — or omit it to use your active
              dashboard gateway.
            </li>
            <li>
              <strong>4. Webhook Endpoint:</strong> Point your gateway dashboard webhook to{' '}
              <span className="mono">
                {apiBase}/webhook/{publicKey}/{provider}
              </span>
              .
            </li>
          </ul>
        </Card>

        <Card>
          <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '10px' }}>
            API Endpoints Reference ({provider.toUpperCase()})
          </h2>
          <div className="apple-table-wrap">
            <table className="apple-table">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Auth Header</th>
                  <th>Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="mono">POST /api/v1/create-order</td>
                  <td className="mono">x-public-key</td>
                  <td>Create order / session / PaymentIntent</td>
                </tr>
                <tr>
                  <td className="mono">POST /api/v1/verify</td>
                  <td className="mono">x-public-key</td>
                  <td>Verify payment signature or gateway status</td>
                </tr>
                <tr>
                  <td className="mono">POST /api/v1/refund</td>
                  <td className="mono">x-secret-key</td>
                  <td>Server-to-server refund (never expose in browser)</td>
                </tr>
                <tr>
                  <td className="mono">POST /api/v1/webhook/:publicKey/:provider</td>
                  <td className="mono">Gateway signature</td>
                  <td>Async payment &amp; refund status updates</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
            Step 1: Load {provider.toUpperCase()} Checkout Script
          </h2>
          <CodeBlock title="index.html" language="html" code={currentSnippet.html} />
        </Card>

        <Card>
          <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
            Step 2 & 3: Create Order, Checkout & Verify Payment
          </h2>
          <CodeBlock title="PayButton.jsx" language="jsx" code={currentSnippet.react} />
        </Card>

        <Card>
          <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
            Optional: Trigger Refunds (Server-to-Server)
          </h2>
          <CodeBlock title="refund.js" language="javascript" code={currentSnippet.refund} />
        </Card>

        {user && (
          <Card style={{ background: 'var(--bg-tertiary)' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '6px' }}>
              Live Test Playground ({provider.toUpperCase()})
            </h2>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Test your configured {provider} keys right here.
            </p>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
              <Input
                label="Test Amount (INR)"
                type="number"
                min="1"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                style={{ width: '180px' }}
              />
              <Button variant="primary" loading={testing} onClick={handleTestCheckout}>
                <Play size={14} /> Launch {provider} Test
              </Button>
            </div>
            {testResult && (
              <p
                style={{
                  marginTop: '14px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  color:
                    testResult.includes('Verified') || testResult.includes('created')
                      ? '#168A28'
                      : 'var(--accent-red)',
                }}
              >
                {testResult}
              </p>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
