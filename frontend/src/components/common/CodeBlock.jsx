import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function CodeBlock({ title, code, language = 'javascript' }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success(`Copied ${title || 'code'} to clipboard`);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        background: '#1D1D1F',
        color: '#F5F5F7',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          background: 'rgba(255,255,255,0.04)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 500, color: '#A1A1A6' }}>
          {title || language}
        </span>
        <button
          onClick={handleCopy}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255,255,255,0.08)',
            border: 'none',
            color: '#F5F5F7',
            borderRadius: '980px',
            padding: '5px 12px',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          {copied ? <Check size={13} color="#28CD41" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        style={{
          padding: '16px',
          margin: 0,
          overflowX: 'auto',
          fontFamily: 'var(--font-mono)',
          fontSize: '12.5px',
          lineHeight: 1.6,
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
