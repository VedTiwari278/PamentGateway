import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';

export default function ThreeThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [pressed, setPressed] = useState(false);
  const isDark = theme === 'dark';

  const handleToggle = () => {
    const next = isDark ? 'Light' : 'Dark';
    toggleTheme();
    toast.info(`Switched to ${next} Theme`, 2000);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
      aria-label="Toggle Dark/Light Theme"
      style={{
        position: 'relative',
        width: '72px',
        height: '34px',
        padding: '4px',
        borderRadius: '980px',
        border: isDark
          ? '1px solid rgba(255, 255, 255, 0.18)'
          : '1px solid rgba(56, 189, 248, 0.45)',
        background: isDark
          ? 'linear-gradient(135deg, #070B19 0%, #131C3A 55%, #1E1B4B 100%)'
          : 'linear-gradient(135deg, #38BDF8 0%, #60A5FA 55%, #93C5FD 100%)',
        boxShadow: isDark
          ? 'inset 0 3px 8px rgba(0, 0, 0, 0.8), 0 0 14px rgba(41, 151, 255, 0.15)'
          : 'inset 0 2px 6px rgba(3, 105, 161, 0.35), 0 4px 12px rgba(56, 189, 248, 0.3)',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        overflow: 'hidden',
        transform: pressed ? 'scale(0.95)' : 'scale(1)',
        transition:
          'background 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease, transform 0.15s ease',
        flexShrink: 0,
      }}
    >
      {/* Night Sky Stars & Shooting Star (Dark Mode) */}
      <svg
        width="32"
        height="24"
        viewBox="0 0 32 24"
        fill="none"
        style={{
          position: 'absolute',
          right: '7px',
          opacity: isDark ? 1 : 0,
          transform: isDark ? 'translateY(0) scale(1)' : 'translateY(8px) scale(0.6)',
          transition: 'opacity 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
          pointerEvents: 'none',
        }}
      >
        <path d="M9 4L9.8 6.7L12.5 7.5L9.8 8.3L9 11L8.2 8.3L5.5 7.5L8.2 6.7L9 4Z" fill="#FFFFFF" />
        <path d="M23 13L23.5 14.8L25.3 15.3L23.5 15.8L23 17.6L22.5 15.8L20.7 15.3L22.5 14.8L23 13Z" fill="#93C5FD" />
        <circle cx="20" cy="6" r="1.2" fill="#E2E8F0" />
        <circle cx="15" cy="18" r="1" fill="#FFFFFF" opacity="0.8" />
        <circle cx="27" cy="9" r="0.9" fill="#93C5FD" opacity="0.7" />
      </svg>

      {/* Layered Fluffy Clouds (Light Mode) */}
      <svg
        width="34"
        height="24"
        viewBox="0 0 34 24"
        fill="none"
        style={{
          position: 'absolute',
          left: '6px',
          opacity: isDark ? 0 : 1,
          transform: isDark ? 'translateY(-8px) scale(0.6)' : 'translateY(0) scale(1)',
          transition: 'opacity 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
          pointerEvents: 'none',
        }}
      >
        <path
          d="M8 18H23.5C25.43 18 27 16.43 27 14.5C27 12.7 25.65 11.22 23.9 11.02C23.35 8.72 21.28 7 18.8 7C15.9 7 13.55 9.35 13.55 12.25C13.55 12.42 13.56 12.58 13.58 12.75C11.98 13.02 10.75 14.41 10.75 16.1C10.75 17.15 8 18 8 18Z"
          fill="rgba(255,255,255,0.92)"
        />
        <path
          d="M4 20H15C16.1 20 17 19.1 17 18C17 16.95 16.2 16.1 15.15 16.02C14.8 14.7 13.6 13.75 12.2 13.75C10.5 13.75 9.15 15.1 9.15 16.8C9.15 16.95 9.16 17.1 9.18 17.24C8.2 17.4 7.5 18.2 7.5 19.2C7.5 19.65 4 20 4 20Z"
          fill="rgba(255,255,255,0.6)"
        />
      </svg>

      {/* 3D Celestial Sphere Thumb (Cratered Moon <-> Radiant Sun) */}
      <span
        style={{
          position: 'relative',
          width: '26px',
          height: '26px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: isDark
            ? 'translateX(0px) rotate(0deg)'
            : 'translateX(38px) rotate(180deg)',
          transition:
            'transform 0.48s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.35s ease, box-shadow 0.35s ease',
          background: isDark
            ? 'radial-gradient(circle at 30% 28%, #FFFFFF 0%, #DCE4F0 52%, #7D8CA3 100%)'
            : 'radial-gradient(circle at 30% 28%, #FEF9C3 0%, #FACC15 52%, #EA580C 100%)',
          boxShadow: isDark
            ? '0 2px 8px rgba(0, 0, 0, 0.65), 0 0 14px rgba(147, 197, 253, 0.55), inset -2px -2px 4px rgba(0, 0, 0, 0.25)'
            : '0 2px 8px rgba(234, 88, 12, 0.5), 0 0 16px rgba(250, 204, 21, 0.8), inset -2px -2px 4px rgba(194, 65, 12, 0.35)',
        }}
      >
        {/* Subtle 3D Moon Craters (Dark) / Sun Core Glow (Light) */}
        {isDark ? (
          <>
            <span
              style={{
                position: 'absolute',
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: 'rgba(100, 116, 139, 0.35)',
                top: '6px',
                left: '14px',
              }}
            />
            <span
              style={{
                position: 'absolute',
                width: '3.5px',
                height: '3.5px',
                borderRadius: '50%',
                background: 'rgba(100, 116, 139, 0.3)',
                bottom: '6px',
                left: '8px',
              }}
            />
            <span
              style={{
                position: 'absolute',
                width: '2.5px',
                height: '2.5px',
                borderRadius: '50%',
                background: 'rgba(100, 116, 139, 0.25)',
                bottom: '9px',
                right: '5px',
              }}
            />
          </>
        ) : (
          <span
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.45)',
              filter: 'blur(2px)',
            }}
          />
        )}
      </span>
    </button>
  );
}
