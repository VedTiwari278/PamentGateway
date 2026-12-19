import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Copy,
  Play,
  Receipt,
  X,
  Sparkles,
} from 'lucide-react';

export default function SetupTourBox({ stats, onCopyKey, copied }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);

  const steps = [
    {
      id: 'gateway',
      title: 'Step 1: Connect Gateway',
      desc: 'Add your Razorpay, Cashfree, or Stripe API keys to activate FluxPay.',
      actionLabel: stats?.isConfigured ? 'Open Credentials' : 'Connect Gateway',
      done: Boolean(stats?.isConfigured),
      icon: KeyRound,
      onClick: () => navigate('/credentials'),
    },
    {
      id: 'key',
      title: 'Step 2: Copy Public Key',
      desc: 'Copy your x-public-key to authenticate requests from your website.',
      actionLabel: copied ? 'Copied!' : 'Copy Public Key',
      done: Boolean(copied),
      icon: Copy,
      onClick: () => onCopyKey && onCopyKey(),
    },
    {
      id: 'test',
      title: 'Step 3: Test Payment',
      desc: 'Open the integration guide, copy your snippet, and run a test order.',
      actionLabel: 'Open Test Playground',
      done: (stats?.totalOrders || 0) > 0,
      icon: Play,
      onClick: () => navigate('/guide'),
    },
    {
      id: 'transactions',
      title: 'Step 4: Track Payments',
      desc: 'View verified orders, statuses, and paginated history in one place.',
      actionLabel: 'View Transactions',
      done: (stats?.paidCount || 0) > 0,
      icon: Receipt,
      onClick: () => navigate('/transactions'),
    },
  ];

  const firstPendingIndex = steps.findIndex((s) => !s.done);
  const [stepIndex, setStepIndex] = useState(firstPendingIndex === -1 ? 0 : firstPendingIndex);

  const current = steps[stepIndex];
  const Icon = current.icon;
  const doneCount = steps.filter((s) => s.done).length;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="setup-tour-fab"
        title="Open Setup Guide"
      >
        <Sparkles size={16} />
        <span>Setup ({doneCount}/4)</span>
      </button>
    );
  }

  return (
    <div className="setup-tour-box" role="region" aria-label="Interactive Setup Guide">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.07em',
            color: 'var(--accent-blue)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Sparkles size={13} /> SETUP GUIDE • {doneCount}/4
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Minimize setup guide"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            display: 'flex',
            padding: '2px',
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Clickable square step card */}
      <button
        type="button"
        onClick={current.onClick}
        className="setup-tour-card"
        style={{
          width: '100%',
          textAlign: 'left',
          padding: '16px',
          borderRadius: '14px',
          border: '1px solid rgba(41, 151, 255, 0.35)',
          background: 'rgba(10, 132, 255, 0.08)',
          cursor: 'pointer',
          color: 'var(--text-primary)',
          transition: 'transform 0.18s ease, background 0.18s ease',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '8px',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: current.done ? 'rgba(48, 209, 88, 0.18)' : 'rgba(10, 132, 255, 0.2)',
              color: current.done ? 'var(--accent-green)' : 'var(--accent-blue)',
            }}
          >
            {current.done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
          </div>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: current.done ? 'var(--accent-green)' : 'var(--accent-blue)',
            }}
          >
            {current.done ? 'Done' : 'Click to open →'}
          </span>
        </div>

        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px' }}>{current.title}</h3>
        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {current.desc}
        </p>

        <div
          style={{
            marginTop: '12px',
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 600,
            padding: '6px 12px',
            borderRadius: '980px',
            background: current.done ? 'var(--btn-sec-bg)' : 'var(--accent-blue)',
            color: current.done ? 'var(--text-primary)' : '#fff',
          }}
        >
          {current.actionLabel}
        </div>
      </button>

      {/* Progress dots + Prev / Next */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '12px',
        }}
      >
        <button
          type="button"
          onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
          disabled={stepIndex === 0}
          className="btn btn-secondary btn-sm"
          style={{ padding: '6px 10px', opacity: stepIndex === 0 ? 0.4 : 1 }}
        >
          <ChevronLeft size={14} /> Prev
        </button>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to ${s.title}`}
              style={{
                width: idx === stepIndex ? '18px' : '7px',
                height: '7px',
                borderRadius: '980px',
                border: 'none',
                cursor: 'pointer',
                background:
                  idx === stepIndex
                    ? 'var(--accent-blue)'
                    : s.done
                      ? 'var(--accent-green)'
                      : 'var(--border-light)',
                transition: 'all 0.2s ease',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
          disabled={stepIndex === steps.length - 1}
          className="btn btn-secondary btn-sm"
          style={{ padding: '6px 10px', opacity: stepIndex === steps.length - 1 ? 0.4 : 1 }}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
