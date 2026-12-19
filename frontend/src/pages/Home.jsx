import { Link } from 'react-router-dom';
import { ShieldCheck, KeyRound, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import CodeBlock from '../components/common/CodeBlock';
import Logo from '../components/common/Logo';
import ThreeVaultScene from '../components/common/ThreeVaultScene';

const PREVIEW_CODE = `// Option A: Call FluxPay directly from your frontend
const res = await fetch("http://localhost:5000/api/v1/create-order", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-public-key": "pk_live_your_key"
  },
  body: JSON.stringify({ amount: 499, currency: "INR" })
});
const { orderId, razorpayKeyId, amount } = await res.json();`;

export default function Home() {
  const { user } = useAuth();

  return (
    <div style={{ background: 'transparent' }}>
      {/* Band 1: Apple Dark Hero over full-page grid & waving 3D mat */}
      <section
        style={{
          padding: '84px 0 72px',
          textAlign: 'center',
          background: 'transparent',
        }}
      >
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
            <Logo size={58} />
          </div>
          <h1 className="hero-title" style={{ color: 'var(--text-primary)', marginBottom: '14px' }}>
            FluxPay.
          </h1>
          <p
            style={{
              fontSize: 'clamp(1.25rem, 2.4vw, 1.65rem)',
              fontWeight: 400,
              color: 'var(--text-secondary)',
              letterSpacing: '-0.015em',
              marginBottom: '28px',
            }}
          >
            Personal payment infrastructure. Built for every app you ship.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link to={user ? '/dashboard' : '/register'}>
              <Button variant="primary" size="lg">
                {user ? 'Open Dashboard' : 'Get Started'}
              </Button>
            </Link>
            <Link to="/guide">
              <Button variant="outline-blue" size="lg">
                Learn more
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Band 2: Full-width Showcase Band with Three.js 3D ATM Card */}
      <section style={{ padding: '24px 0 64px', background: 'transparent' }}>
        <div className="container">
          <div
            style={{
              padding: '64px 32px',
              background: '#090A0F',
              borderRadius: '28px',
              border: '1px solid var(--border-light)',
              color: '#F5F5F7',
              textAlign: 'center',
            }}
          >
          <h2
            style={{
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              marginBottom: '12px',
            }}
          >
            Your Razorpay keys. Encrypted.
          </h2>
          <p
            style={{
              fontSize: 'clamp(1.05rem, 1.8vw, 1.35rem)',
              color: '#A1A1A6',
              marginBottom: '16px',
            }}
          >
            Connect your credentials once. Call two endpoints from any frontend.
          </p>

          <ThreeVaultScene height={380} />

            <div style={{ textAlign: 'left', marginTop: '16px' }}>
              <CodeBlock title="Option A — Frontend Checkout" code={PREVIEW_CODE} />
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Full-width Bento Grid */}
      <section style={{ padding: '80px 0', background: 'transparent' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <h2 className="section-title" style={{ marginBottom: '8px' }}>
              Engineered for reliability.
            </h2>
            <p className="subtitle">
              Zero layout shifts. Strict per-user isolation. HTTP-only cookie security.
            </p>
          </div>

          <div className="bento-grid">
            <Card hover>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'rgba(0,113,227,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <KeyRound size={20} color="#0071E3" />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>
                AES-256-GCM Vault
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Your Razorpay Key Secret and Webhook Secret are encrypted at rest and never
                sent to the browser.
              </p>
            </Card>

            <Card hover>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'rgba(40,205,65,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <ShieldCheck size={20} color="#168A28" />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>
                Cookie-Based Auth
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Each account sees only its own Razorpay setup, API keys, and payment records.
              </p>
            </Card>

            <Card hover>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'var(--btn-sec-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <Zap size={20} color="var(--text-primary)" />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>
                Instant Option A APIs
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Create orders, open Razorpay popup, and verify signatures in minutes.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
