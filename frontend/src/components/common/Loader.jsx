import Logo from './Logo';

export default function Loader({
  size = 'md',
  fullScreen = false,
  inline = false,
  label = '',
}) {
  const dimensions = {
    xs: 18,
    sm: 26,
    md: 44,
    lg: 56,
  };

  const iconSize = dimensions[size] || 44;

  const spinner = (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: inline ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: inline ? '8px' : '14px',
      }}
    >
      <div className="logo-loader-wrap">
        {size !== 'xs' && <div className="logo-loader-ring" />}
        <Logo size={iconSize} circular />
      </div>
      {label && (
        <span
          style={{
            fontSize: size === 'xs' ? '12px' : '14px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 48px)',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-secondary)',
        }}
      >
        {spinner}
      </div>
    );
  }

  if (inline) {
    return spinner;
  }

  return (
    <div
      style={{
        width: '100%',
        padding: '64px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {spinner}
    </div>
  );
}
