import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Building2,
  Calendar,
  KeyRound,
  Lock,
  Fingerprint,
  CheckCircle2,
  ArrowUpRight,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

export default function Profile() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of FluxPay');
    navigate('/login');
  };

  const initials = (user?.name || 'FP')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="container" style={{ padding: '36px 32px 72px' }}>
      {/* Header */}
      <div style={{ marginBottom: '26px' }}>
        <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-blue)' }}>
          FLUXPAY ID
        </p>
        <h1 className="section-title" style={{ marginTop: '4px' }}>
          Account & Security
        </h1>
        <p className="subtitle" style={{ marginTop: '4px' }}>
          Manage your merchant identity, cookie session, and encryption posture.
        </p>
      </div>

      {/* Top Profile Banner */}
      <Card style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2997FF 0%, #0071E3 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                flexShrink: 0,
                boxShadow: '0 6px 18px rgba(0, 113, 227, 0.32)',
              }}
            >
              {initials}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {user?.name}
                </h2>
                <span className="badge badge-paid">Verified Merchant</span>
              </div>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {user?.email}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/credentials">
              <Button variant="secondary" size="sm">
                <KeyRound size={14} /> Manage Keys
              </Button>
            </Link>
            <Button variant="danger" size="sm" onClick={handleLogout}>
              <LogOut size={14} /> Sign out
            </Button>
          </div>
        </div>
      </Card>

      {/* Two-Column Full-Width Bento Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
          marginBottom: '20px',
        }}
      >
        {/* Account Details */}
        <Card>
          <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '18px' }}>
            Account Information
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { icon: Mail, label: 'Email Address', value: user?.email || '—' },
              {
                icon: Building2,
                label: 'Project / Business',
                value: user?.companyName || 'Personal Project',
              },
              {
                icon: Calendar,
                label: 'Member Since',
                value: user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '—',
              },
              {
                icon: Fingerprint,
                label: 'Merchant ID',
                value: user?.id || '—',
                mono: true,
              },
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <row.icon size={16} color="var(--text-tertiary)" />
                  <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                    {row.label}
                  </span>
                </div>
                <span
                  className={row.mono ? 'mono' : ''}
                  style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Security Posture */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
            <ShieldCheck size={19} color="#30D158" />
            <h3 style={{ fontSize: '17px', fontWeight: 600 }}>Security & Encryption</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              {
                icon: Lock,
                title: 'HTTP-Only Cookie Session',
                desc: 'JWT stored in secure httpOnly cookie, protected from XSS.',
                status: 'Active',
              },
              {
                icon: KeyRound,
                title: 'AES-256-GCM Secret Vault',
                desc: 'Razorpay Key Secret & Webhook Secret encrypted at rest.',
                status: 'Encrypted',
              },
              {
                icon: ShieldCheck,
                title: 'Strict Tenant Isolation',
                desc: 'Every API query is isolated to your verified Merchant ID.',
                status: 'Enforced',
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <item.icon size={16} color="#2997FF" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div>
                    <p style={{ fontSize: '13.5px', fontWeight: 600 }}>{item.title}</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
                <span className="badge badge-paid" style={{ flexShrink: 0 }}>
                  <CheckCircle2 size={11} style={{ marginRight: 4 }} />
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick Actions Row */}
      <div className="bento-grid">
        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            CREDENTIALS
          </p>
          <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '6px' }}>
            Rotate API Keys or Update Razorpay
          </p>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 14px' }}>
            Regenerate your FluxPay public/secret keys anytime.
          </p>
          <Link to="/credentials">
            <Button variant="secondary" size="sm">
              Open Credentials <ArrowUpRight size={14} />
            </Button>
          </Link>
        </Card>

        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            AUDIT LOGS
          </p>
          <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '6px' }}>
            Inspect Payment History
          </p>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 14px' }}>
            View every order, payment signature, and status update.
          </p>
          <Link to="/transactions">
            <Button variant="secondary" size="sm">
              View Transactions <ArrowUpRight size={14} />
            </Button>
          </Link>
        </Card>

        <Card hover>
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>
            DEVELOPER DOCS
          </p>
          <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '6px' }}>
            Option A Frontend Guide
          </p>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 14px' }}>
            Copy-paste checkout code and test live Razorpay flows.
          </p>
          <Link to="/guide">
            <Button variant="secondary" size="sm">
              Open Guide <ArrowUpRight size={14} />
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
