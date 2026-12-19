import { useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import { Copy, Check, RefreshCw, Shield, CheckCircle2 } from 'lucide-react';
import api, { API_ORIGIN } from '../api/client';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

const PROVIDERS = [
  { id: 'razorpay', label: 'Razorpay', desc: 'UPI, Cards, Netbanking (India)' },
  { id: 'cashfree', label: 'Cashfree', desc: 'PG v3, UPI & Instant Settlements' },
  { id: 'stripe', label: 'Stripe', desc: 'Global Cards, Apple Pay & PaymentIntents' },
];

export default function Credentials() {
  const initialConfig = useLoaderData();
  const toast = useToast();
  const [config, setConfig] = useState(initialConfig);
  const [saving, setSaving] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [copiedKey, setCopiedKey] = useState('');

  const [form, setForm] = useState({
    activeProvider: initialConfig?.activeProvider || 'razorpay',
    businessName: initialConfig?.businessName || '',
    razorpayKeyId: initialConfig?.razorpayKeyId || '',
    razorpayKeySecret: '',
    webhookSecret: '',
    cashfreeAppId: initialConfig?.cashfreeAppId || '',
    cashfreeSecretKey: '',
    cashfreeWebhookSecret: '',
    cashfreeEnv: initialConfig?.cashfreeEnv || 'SANDBOX',
    stripePublishableKey: initialConfig?.stripePublishableKey || '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    allowedDomains: (initialConfig?.allowedDomains || []).join(', '),
  });

  const selectedProvider = form.activeProvider;

  const copyValue = async (label, value) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(label);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        activeProvider: form.activeProvider,
        businessName: form.businessName,
        allowedDomains: form.allowedDomains
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        razorpayKeyId: form.razorpayKeyId,
        cashfreeAppId: form.cashfreeAppId,
        cashfreeEnv: form.cashfreeEnv,
        stripePublishableKey: form.stripePublishableKey,
      };

      if (form.razorpayKeySecret.trim()) payload.razorpayKeySecret = form.razorpayKeySecret.trim();
      if (form.webhookSecret.trim()) payload.webhookSecret = form.webhookSecret.trim();
      if (form.cashfreeSecretKey.trim()) payload.cashfreeSecretKey = form.cashfreeSecretKey.trim();
      if (form.cashfreeWebhookSecret.trim()) {
        payload.cashfreeWebhookSecret = form.cashfreeWebhookSecret.trim();
      }
      if (form.stripeSecretKey.trim()) payload.stripeSecretKey = form.stripeSecretKey.trim();
      if (form.stripeWebhookSecret.trim()) {
        payload.stripeWebhookSecret = form.stripeWebhookSecret.trim();
      }

      const { data } = await api.put('/merchant/config', payload);
      setConfig(data.config);
      setForm((prev) => ({
        ...prev,
        razorpayKeySecret: '',
        webhookSecret: '',
        cashfreeSecretKey: '',
        cashfreeWebhookSecret: '',
        stripeSecretKey: '',
        stripeWebhookSecret: '',
      }));
      setMessage({
        type: 'success',
        text: `${selectedProvider.toUpperCase()} credentials encrypted & active gateway updated!`,
      });
      toast.success('Gateway credentials encrypted & saved');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save credentials.';
      setMessage({ type: 'error', text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenLoading(true);
    try {
      const { data } = await api.post('/merchant/regenerate-keys');
      setConfig((prev) => ({
        ...prev,
        publicKey: data.publicKey,
        secretKey: data.secretKey,
      }));
      setMessage({ type: 'success', text: 'FluxPay API keys regenerated.' });
      toast.success('FluxPay API keys regenerated');
    } catch {
      setMessage({ type: 'error', text: 'Failed to regenerate keys.' });
      toast.error('Failed to regenerate keys');
    } finally {
      setRegenLoading(false);
    }
  };

  const apiOrigin = API_ORIGIN || window.location.origin.replace('5173', '5000');
  const webhookUrl = `${apiOrigin}/api/v1/webhook/${config?.publicKey}/${selectedProvider}`;

  return (
    <div className="container" style={{ padding: '36px 32px 64px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 className="section-title">Payment Gateways & API Credentials</h1>
        <p className="subtitle" style={{ marginTop: '6px' }}>
          Configure Razorpay, Cashfree, or Stripe. All secrets are encrypted with AES-256-GCM.
        </p>
      </div>

      {message.text && (
        <div
          style={{
            marginBottom: '20px',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '13.5px',
            fontWeight: 500,
            background:
              message.type === 'success' ? 'rgba(40, 205, 65, 0.12)' : 'rgba(255, 59, 48, 0.1)',
            color: message.type === 'success' ? '#168A28' : 'var(--accent-red)',
          }}
        >
          {message.text}
        </div>
      )}

      <Card style={{ marginBottom: '22px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Shield size={20} color="#0071E3" />
            <h2 style={{ fontSize: '17px', fontWeight: 600 }}>Your FluxPay API Keys</h2>
          </div>
          <Button variant="secondary" size="sm" loading={regenLoading} onClick={handleRegenerate}>
            <RefreshCw size={14} /> Regenerate Keys
          </Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[
            {
              id: 'public',
              label: 'Public Key (Use in Frontend: x-public-key)',
              value: config?.publicKey,
            },
            {
              id: 'secret',
              label: 'Secret Key (Server-to-Server only for Refunds: x-secret-key)',
              value: config?.secretKey,
            },
            {
              id: 'webhook',
              label: `Webhook URL (${selectedProvider.toUpperCase()})`,
              value: webhookUrl,
            },
          ].map((item) => (
            <div key={item.id}>
              <p className="input-label" style={{ marginBottom: '6px' }}>
                {item.label}
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  background: 'var(--bg-secondary)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-light)',
                }}
              >
                <span className="mono" style={{ wordBreak: 'break-all' }}>
                  {item.value}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyValue(item.id, item.value)}
                >
                  {copiedKey === item.id ? <Check size={14} color="#28CD41" /> : <Copy size={14} />}
                  {copiedKey === item.id ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '14px' }}>
          Active Payment Gateway
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '12px',
            marginBottom: '22px',
          }}
        >
          {PROVIDERS.map((p) => {
            const isSelected = selectedProvider === p.id;
            const isReady = Boolean(config?.configuredProviders?.[p.id]);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, activeProvider: p.id }))}
                style={{
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: '14px',
                  cursor: 'pointer',
                  border: isSelected
                    ? '2px solid var(--accent-blue)'
                    : '1px solid var(--border-light)',
                  background: isSelected ? 'rgba(0, 113, 227, 0.06)' : 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '4px',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '15px' }}>{p.label}</span>
                  {isReady && <CheckCircle2 size={16} color="#28CD41" />}
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.desc}</p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} autoComplete="off" className="grid-2x2">
          <Input
            label="Checkout Display Name"
            placeholder="Acme Store"
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
          />

          {selectedProvider === 'razorpay' && (
            <>
              <Input
                label="Razorpay Key ID"
                placeholder="rzp_test_xxxxxxxxxxxxxx"
                value={form.razorpayKeyId}
                onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })}
                required
              />
              <Input
                label="Razorpay Key Secret"
                name="razorpay-key-secret"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasRazorpaySecret
                    ? 'Saved — enter new key secret to update'
                    : 'Enter your Razorpay Key Secret'
                }
                value={form.razorpayKeySecret}
                onChange={(e) => setForm({ ...form, razorpayKeySecret: e.target.value })}
                required={!config?.hasRazorpaySecret}
              />
              <Input
                label="Razorpay Webhook Secret (Optional)"
                name="razorpay-webhook-secret"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasWebhookSecret
                    ? 'Saved — enter new webhook secret to update'
                    : 'Optional webhook secret from Razorpay Dashboard'
                }
                value={form.webhookSecret}
                onChange={(e) => setForm({ ...form, webhookSecret: e.target.value })}
              />
            </>
          )}

          {selectedProvider === 'cashfree' && (
            <>
              <div>
                <label className="input-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Cashfree Environment
                </label>
                <select
                  className="apple-input"
                  value={form.cashfreeEnv}
                  onChange={(e) => setForm({ ...form, cashfreeEnv: e.target.value })}
                >
                  <option value="SANDBOX">Sandbox (Test)</option>
                  <option value="PRODUCTION">Production (Live)</option>
                </select>
              </div>
              <Input
                label="Cashfree App ID (Client ID)"
                placeholder="TEST10xxxxxxxxxxxxxx"
                value={form.cashfreeAppId}
                onChange={(e) => setForm({ ...form, cashfreeAppId: e.target.value })}
                required
              />
              <Input
                label="Cashfree Secret Key"
                name="cashfree-secret-key"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasCashfreeSecret
                    ? 'Saved — enter new secret key to update'
                    : 'Enter your Cashfree Secret Key'
                }
                value={form.cashfreeSecretKey}
                onChange={(e) => setForm({ ...form, cashfreeSecretKey: e.target.value })}
                required={!config?.hasCashfreeSecret}
              />
              <Input
                label="Cashfree Webhook Secret (Optional)"
                name="cashfree-webhook-secret"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasCashfreeWebhookSecret
                    ? 'Saved — enter new webhook secret to update'
                    : 'Optional (defaults to Secret Key if omitted)'
                }
                value={form.cashfreeWebhookSecret}
                onChange={(e) => setForm({ ...form, cashfreeWebhookSecret: e.target.value })}
              />
            </>
          )}

          {selectedProvider === 'stripe' && (
            <>
              <Input
                label="Stripe Publishable Key"
                placeholder="pk_test_xxxxxxxxxxxxxx"
                value={form.stripePublishableKey}
                onChange={(e) => setForm({ ...form, stripePublishableKey: e.target.value })}
                required
              />
              <Input
                label="Stripe Secret Key"
                name="stripe-secret-key"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasStripeSecret
                    ? 'Saved — enter new secret key to update'
                    : 'sk_test_xxxxxxxxxxxxxx'
                }
                value={form.stripeSecretKey}
                onChange={(e) => setForm({ ...form, stripeSecretKey: e.target.value })}
                required={!config?.hasStripeSecret}
              />
              <Input
                label="Stripe Webhook Signing Secret (Optional)"
                name="stripe-webhook-secret"
                type="password"
                autoComplete="new-password"
                placeholder={
                  config?.hasStripeWebhookSecret
                    ? 'Saved — enter new webhook secret to update'
                    : 'whsec_xxxxxxxxxxxxxx'
                }
                value={form.stripeWebhookSecret}
                onChange={(e) => setForm({ ...form, stripeWebhookSecret: e.target.value })}
              />
            </>
          )}

          <Input
            label="Allowed Frontend Domains (Optional, comma-separated)"
            placeholder="localhost:3000, myapp.vercel.app"
            hint="Leave empty to allow requests from any domain."
            value={form.allowedDomains}
            onChange={(e) => setForm({ ...form, allowedDomains: e.target.value })}
          />

          <div style={{ gridColumn: '1 / -1', marginTop: '6px' }}>
            <Button type="submit" variant="primary" size="lg" loading={saving}>
              Save {selectedProvider.toUpperCase()} Credentials
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
