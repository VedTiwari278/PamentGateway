import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, Sparkles, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const removeToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 3000) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      timersRef.current[id] = setTimeout(() => {
        removeToast(id);
      }, duration);
    },
    [removeToast]
  );

  const toast = {
    success: (msg, dur) => showToast(msg, 'success', dur),
    error: (msg, dur) => showToast(msg, 'error', dur),
    info: (msg, dur) => showToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Apple Dynamic Island Style Floating Pill Toasts */}
      <div
        style={{
          position: 'fixed',
          top: '62px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          pointerEvents: 'none',
        }}
        aria-live="polite"
      >
        {toasts.map((item) => {
          const icon =
            item.type === 'success' ? (
              <CheckCircle2 size={17} color="#30D158" />
            ) : item.type === 'error' ? (
              <AlertCircle size={17} color="#FF453A" />
            ) : (
              <Sparkles size={17} color="#2997FF" />
            );

          return (
            <div key={item.id} className="dynamic-island-toast">
              <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>{icon}</span>
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--toast-text)' }}>
                {item.message}
              </span>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                style={{
                  background: 'var(--toast-close-bg)',
                  border: 'none',
                  color: 'var(--toast-close-color)',
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  marginLeft: '4px',
                }}
                aria-label="Dismiss notification"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
