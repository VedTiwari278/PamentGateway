import { useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import { QrCode, Link2, Copy, Check, ExternalLink, Eye, EyeOff, X } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

const PROVIDERS = [
  { id: 'razorpay', label: 'Razorpay' },
  { id: 'cashfree', label: 'Cashfree' },
  { id: 'stripe', label: 'Stripe' },
];

export default function PaymentLinks() {
  const config = useLoaderData();
  const toast = useToast();

  const configuredMap = config?.configuredProviders || {};
  const availableProviders = PROVIDERS.filter((p) => configuredMap[p.id]);
  const defaultProvider = availableProviders[0]?.id || config?.activeProvider || 'razorpay';

  const [form, setForm] = useState({
    provider: defaultProvider,
    amount: '499',
    description: '',
    customerEmail: '',
    customerPhone: '',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [showQr, setShowQr] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/merchant/payment-link', {
        provider: form.provider,
        amount: Number(form.amount),
        currency: 'INR',
        description: form.description,
        customerEmail: form.customerEmail,
        customerPhone: form.customerPhone,
      });
      setResult(data);
      setShowQr(false);
      setShowLink(false);
      setCopied(false);
      toast.success('Payment Link & QR generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate payment link.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.paymentUrl) return;
    await navigator.clipboard.writeText(result.paymentUrl);
    setCopied(true);
    toast.success('Payment link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="container" style={{ padding: '36px 32px 64px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 className="section-title">Payment Links &amp; QR</h1>
        <p className="subtitle" style={{ marginTop: '6px' }}>
          Generate a direct payment link and QR code from any of your saved gateways.
        </p>
      </div>

      <Card>
        <form onSubmit={handleGenerate} className="grid-2x2">
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: '6px' }}>
              Select Gateway
            </label>
            <select
              className="apple-input"
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} {configuredMap[p.id] ? '(Active)' : '(Not Configured)'}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Amount (INR)"
            type="number"
            min="1"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />

          <Input
            label="Description / Purpose"
            placeholder="Order payment"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <Input
            label="Customer Email (Optional)"
            type="email"
            placeholder="customer@example.com"
            value={form.customerEmail}
            onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
          />

          <Input
            label="Customer Phone (Optional)"
            placeholder="9999999999"
            value={form.customerPhone}
            onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
          />

          <div style={{ gridColumn: '1 / -1', marginTop: '6px' }}>
            <Button type="submit" variant="primary" size="lg" loading={loading}>
              <QrCode size={16} /> Generate Payment Link &amp; QR
            </Button>
          </div>
        </form>
      </Card>

      {/* Popup modal with blurred QR & Link reveal */}
      {result && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 100,
          }}
        >
          <Card
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '24px',
              position: 'relative',
            }}
          >
            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label="Close popup"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'var(--btn-sec-bg)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <p
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--accent-blue)',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {result.provider} • ₹{(result.amount / 100).toFixed(2)} {result.currency}
            </p>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px', marginBottom: '18px' }}>
              Payment QR &amp; Link Ready
            </h2>

            {/* Blurred QR Box */}
            <div style={{ marginBottom: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span className="input-label">Direct QR Code</span>
                {showQr && (
                  <button
                    type="button"
                    onClick={() => setShowQr(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <EyeOff size={13} /> Hide
                  </button>
                )}
              </div>

              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '18px',
                  borderRadius: '14px',
                  background: '#ffffff',
                  border: '1px solid var(--border-light)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={result.qrCodeUrl}
                  alt="Payment QR Code"
                  style={{
                    width: '210px',
                    height: '210px',
                    display: 'block',
                    filter: showQr ? 'none' : 'blur(14px)',
                    transition: 'filter 0.25s ease',
                  }}
                />
                {!showQr && (
                  <button
                    type="button"
                    onClick={() => setShowQr(true)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: 'rgba(10, 12, 16, 0.45)',
                      color: '#ffffff',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    <Eye size={22} />
                    Click to view QR
                  </button>
                )}
              </div>
            </div>

            {/* Blurred Payment Link Box */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span className="input-label">Direct Payment Link</span>
                {showLink && (
                  <button
                    type="button"
                    onClick={() => setShowLink(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <EyeOff size={13} /> Hide
                  </button>
                )}
              </div>

              <div
                style={{
                  position: 'relative',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)',
                  overflow: 'hidden',
                }}
              >
                <p
                  className="mono"
                  style={{
                    wordBreak: 'break-all',
                    filter: showLink ? 'none' : 'blur(6px)',
                    userSelect: showLink ? 'text' : 'none',
                    transition: 'filter 0.25s ease',
                  }}
                >
                  {result.paymentUrl}
                </p>

                {!showLink && (
                  <button
                    type="button"
                    onClick={() => setShowLink(true)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: 'rgba(10, 12, 16, 0.45)',
                      color: '#ffffff',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      fontWeight: 600,
                    }}
                  >
                    <Link2 size={16} />
                    Click to view Link
                  </button>
                )}
              </div>

              {showLink && (
                <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                  <Button variant="secondary" size="sm" onClick={handleCopy} style={{ flex: 1 }}>
                    {copied ? <Check size={14} color="#28CD41" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </Button>
                  <a
                    href={result.paymentUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1 }}
                  >
                    <Button variant="primary" size="sm" style={{ width: '100%' }}>
                      <ExternalLink size={14} /> Open Link
                    </Button>
                  </a>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
