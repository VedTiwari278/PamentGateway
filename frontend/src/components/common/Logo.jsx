export default function Logo({ size = 32, showText = false, circular = false, className = '' }) {
  const outerRadius = circular ? 30 : 16;
  const innerRadius = circular ? 29.5 : 15.5;
  return (
    <div
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', userSelect: 'none' }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="FluxPay Logo"
        style={{
          flexShrink: 0,
          display: 'block',
          filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.14))',
        }}
      >
        <defs>
          <linearGradient id="fp-bg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D1D1F" />
            <stop offset="100%" stopColor="#0A0A0C" />
          </linearGradient>
          <linearGradient id="fp-blue" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2997FF" />
            <stop offset="100%" stopColor="#0071E3" />
          </linearGradient>
        </defs>

        {/* Sleek Obsidian Squircle or Circle */}
        <rect x="2" y="2" width="60" height="60" rx={outerRadius} fill="url(#fp-bg)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx={innerRadius}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />

        {/* FluxPay Dual-Flow Geometric Emblem */}
        <path
          d="M19 20C19 18.8954 19.8954 18 21 18H45L39.5 26H27V30H38L33.5 37H27V46H19V20Z"
          fill="#FFFFFF"
        />
        <path
          d="M32 37H43L37.5 46H29.5L32 37Z"
          fill="url(#fp-blue)"
        />
      </svg>

      {showText && (
        <span
          style={{
            fontSize: Math.max(15, size * 0.56),
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
            lineHeight: 1,
          }}
        >
          FluxPay
        </span>
      )}
    </div>
  );
}
