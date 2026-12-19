import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Input({ label, hint, error, className = '', type, style, ...props }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`input-group ${className}`.trim()}>
      {label && <label className="input-label">{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          className="apple-input"
          type={inputType}
          style={{
            width: '100%',
            paddingRight: isPassword ? '40px' : undefined,
            ...style,
          }}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide value' : 'Show value'}
            title={showPassword ? 'Hide' : 'View'}
            style={{
              position: 'absolute',
              right: '10px',
              background: 'none',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {hint && !error && <span className="input-hint">{hint}</span>}
      {error && (
        <span style={{ fontSize: '12px', color: 'var(--accent-red)', fontWeight: 500 }}>
          {error}
        </span>
      )}
    </div>
  );
}
