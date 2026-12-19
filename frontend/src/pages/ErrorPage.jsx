import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import { WifiOff, AlertTriangle, RefreshCw, Home, LogIn } from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

export default function ErrorPage() {
  const error = useRouteError();

  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
  const errorCode = error?.code || '';
  const errorMsg = error?.message || '';
  const status = isRouteErrorResponse(error) ? error.status : error?.response?.status;

  const isNetworkError =
    isOffline ||
    errorCode === 'ERR_NETWORK' ||
    errorCode === 'ECONNABORTED' ||
    errorCode === 'ERR_CANCELED' ||
    errorMsg.toLowerCase().includes('network') ||
    errorMsg.toLowerCase().includes('aborted');

  let title = 'Something went wrong';
  let description =
    'An unexpected error occurred while loading this page. Please try again in a moment.';
  let badgeText = status ? `ERROR ${status}` : 'ERROR';

  if (isNetworkError) {
    title = 'Connection Interrupted';
    description =
      'Unable to reach the FluxPay server. Check your internet connection or try refreshing the page.';
    badgeText = 'NETWORK ERROR';
  } else if (status === 404) {
    title = 'Page Not Found';
    description = 'The page you are looking for does not exist or has been moved.';
    badgeText = '404 NOT FOUND';
  } else if (status === 401) {
    title = 'Session Expired';
    description = 'Please sign in again to access your FluxPay dashboard.';
    badgeText = '401 UNAUTHORIZED';
  }

  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
      }}
    >
      <Card
        style={{
          maxWidth: '480px',
          width: '100%',
          textAlign: 'center',
          padding: '40px 28px',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            margin: '0 auto 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isNetworkError
              ? 'rgba(255, 159, 10, 0.14)'
              : 'rgba(255, 69, 58, 0.14)',
            color: isNetworkError ? 'var(--accent-amber)' : 'var(--accent-red)',
          }}
        >
          {isNetworkError ? <WifiOff size={26} /> : <AlertTriangle size={26} />}
        </div>

        <p
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: isNetworkError ? 'var(--accent-amber)' : 'var(--accent-red)',
            marginBottom: '8px',
          }}
        >
          {badgeText}
        </p>

        <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '10px' }}>{title}</h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--text-secondary)',
            lineHeight: 1.55,
            marginBottom: '26px',
          }}
        >
          {description}
        </p>

        <div
          style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Button variant="primary" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw size={14} /> Try Again
          </Button>
          <Link to="/">
            <Button variant="secondary" size="sm">
              <Home size={14} /> Go Home
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              <LogIn size={14} /> Sign In
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
