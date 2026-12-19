import { useState } from 'react';
import { Link, useLoaderData } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import SetupTourBox from '../components/common/SetupTourBox';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const { stats, recentTransactions: recent } = useLoaderData();
  const [copied, setCopied] = useState(false);

  const copyPublicKey = async () => {
    if (!stats?.publicKey) return;
    await navigator.clipboard.writeText(stats.publicKey);
    setCopied(true);
    toast.success('Public key copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="container" style={{ padding: '36px 22px 64px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            WELCOME BACK, {user?.name?.toUpperCase()}
          </p>
          <h1 className="section-title" style={{ marginTop: '4px' }}>
            Payment Overview
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link to="/guide">
            <Button variant="secondary" size="sm">
              Option A Guide
            </Button>
          </Link>
          <Link to="/credentials">
            <Button variant="primary" size="sm">
              Configure Gateway
            </Button>
          </Link>
        </div>
      </div>

      {(!stats?.isConfigured || (stats?.totalOrders || 0) === 0) && (
        <Card
          style={{
            marginBottom: '22px',
            background: 'rgba(0, 113, 227, 0.05)',
            borderColor: 'rgba(0, 113, 227, 0.22)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '16px',
            }}
          >
            <div>
              <p style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--accent-blue)', letterSpacing: '0.06em' }}>
                FIRST-TIME SETUP GUIDE
              </p>
              <h2 style={{ fontSize: '18px', fontWeight: 600, marginTop: '2px' }}>
                Start accepting payments in 3 easy steps
              </h2>
            </div>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '980px',
                background: 'var(--btn-sec-bg)',
                color: 'var(--text-primary)',
              }}
            >
              {(stats?.isConfigured ? 1 : 0) + ((stats?.totalOrders || 0) > 0 ? 1 : 0) + (copied ? 1 : 0)} / 3 done
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            <div
              style={{
                padding: '14px',
                borderRadius: '14px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                {stats?.isConfigured ? (
                  <CheckCircle2 size={18} color="#28CD41" />
                ) : (
                  <AlertCircle size={18} color="#0071E3" />
                )}
                <strong style={{ fontSize: '14px' }}>1. Connect Gateway</strong>
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Add Razorpay, Cashfree, or Stripe keys securely.
              </p>
              <Link to="/credentials">
                <Button variant={stats?.isConfigured ? 'secondary' : 'primary'} size="sm">
                  {stats?.isConfigured ? 'Manage Keys' : 'Connect Now'} <ArrowUpRight size={14} />
                </Button>
              </Link>
            </div>

            <div
              style={{
                padding: '14px',
                borderRadius: '14px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                {copied ? (
                  <CheckCircle2 size={18} color="#28CD41" />
                ) : (
                  <Copy size={16} color="var(--accent-blue)" />
                )}
                <strong style={{ fontSize: '14px' }}>2. Copy Public Key</strong>
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Use it in your app&apos;s <span className="mono">x-public-key</span> header.
              </p>
              <Button variant="secondary" size="sm" onClick={copyPublicKey}>
                {copied ? 'Copied!' : 'Copy Key'}
              </Button>
            </div>

            <div
              style={{
                padding: '14px',
                borderRadius: '14px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                {(stats?.totalOrders || 0) > 0 ? (
                  <CheckCircle2 size={18} color="#28CD41" />
                ) : (
                  <ArrowUpRight size={18} color="var(--accent-blue)" />
                )}
                <strong style={{ fontSize: '14px' }}>3. Integrate &amp; Test</strong>
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Copy the ready-made snippet and run a test order.
              </p>
              <Link to="/guide">
                <Button variant={stats?.isConfigured ? 'primary' : 'secondary'} size="sm">
                  Open Setup Guide <ArrowUpRight size={14} />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div className="bento-grid" style={{ marginBottom: '24px' }}>
        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            TOTAL COLLECTED
          </p>
          <p style={{ fontSize: '28px', fontWeight: 700, marginTop: '8px', letterSpacing: '-0.03em' }}>
            ₹{stats?.totalVolumeInr || '0.00'}
          </p>
          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Verified & captured payments
          </p>
        </Card>

        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            SUCCESSFUL PAYMENTS
          </p>
          <p style={{ fontSize: '28px', fontWeight: 700, marginTop: '8px', letterSpacing: '-0.03em' }}>
            {stats?.paidCount || 0}
          </p>
          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Out of {stats?.totalOrders || 0} total orders
          </p>
        </Card>

        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            GATEWAY STATUS
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
            {stats?.isConfigured ? (
              <>
                <CheckCircle2 size={20} color="#28CD41" />
                <span style={{ fontSize: '17px', fontWeight: 600 }}>Active</span>
              </>
            ) : (
              <>
                <AlertCircle size={20} color="#FF9500" />
                <span style={{ fontSize: '17px', fontWeight: 600 }}>Setup Needed</span>
              </>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
            {(stats?.activeGateways && stats.activeGateways.length > 0
              ? stats.activeGateways
              : stats?.isConfigured
                ? [stats?.activeProvider || 'razorpay']
                : []
            ).map((gw) => (
              <span
                key={gw}
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  padding: '3px 9px',
                  borderRadius: '980px',
                  background: 'rgba(48, 209, 88, 0.14)',
                  color: 'var(--accent-green)',
                  border: '1px solid rgba(48, 209, 88, 0.25)',
                }}
              >
                {gw}
              </span>
            ))}
            {!stats?.isConfigured && (
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                No gateway configured
              </span>
            )}
          </div>
        </Card>

        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            YOUR PUBLIC KEY
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginTop: '10px',
              background: 'var(--bg-secondary)',
              padding: '8px 12px',
              borderRadius: '10px',
            }}
          >
            <span
              className="mono"
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {stats?.publicKey || '—'}
            </span>
            <button
              onClick={copyPublicKey}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--accent-blue)',
                display: 'flex',
              }}
              title="Copy Public Key"
            >
              {copied ? <Check size={15} color="#28CD41" /> : <Copy size={15} />}
            </button>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Use in <span className="mono">x-public-key</span> header
          </p>
        </Card>
      </div>

      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h2 style={{ fontSize: '17px', fontWeight: 600 }}>Recent Transactions</h2>
          <Link to="/transactions" style={{ fontSize: '13px', color: 'var(--accent-link)', fontWeight: 500 }}>
            View all
          </Link>
        </div>

        {recent.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: '14.5px', marginBottom: '12px' }}>No transactions yet.</p>
            <Link to="/guide">
              <Button variant="secondary" size="sm">
                Test Option A Checkout
              </Button>
            </Link>
          </div>
        ) : (
          <div className="apple-table-wrap">
            <table className="apple-table">
              <thead>
                <tr>
                  <th>Gateway</th>
                  <th>Order ID</th>
                  <th>Payment ID</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((tx) => (
                  <tr key={tx._id}>
                    <td style={{ textTransform: 'capitalize', fontWeight: 500 }}>
                      {tx.provider || 'razorpay'}
                    </td>
                    <td className="mono">{tx.providerOrderId || tx.razorpayOrderId}</td>
                    <td className="mono">{tx.providerPaymentId || tx.razorpayPaymentId || '—'}</td>
                    <td style={{ fontWeight: 600 }}>
                      ₹{(tx.amount / 100).toFixed(2)} {tx.currency}
                    </td>
                    <td>
                      <Badge status={tx.status} />
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <SetupTourBox stats={stats} onCopyKey={copyPublicKey} copied={copied} />
    </div>
  );
}
