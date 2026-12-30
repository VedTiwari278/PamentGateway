import { useEffect, useRef, useState } from 'react';
import { useLoaderData, useSearchParams, useRevalidator } from 'react-router-dom';
import { FileSpreadsheet, CheckCircle2, ExternalLink, Unplug, Mail } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

export default function Integrations() {
  const initialData = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const revalidator = useRevalidator();
  const toast = useToast();

  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const handledOAuthRef = useRef(false);

  const googleSheets = initialData?.googleSheets || {
    isConnected: false,
    email: '',
    spreadsheetId: '',
    spreadsheetName: '',
  };

  useEffect(() => {
    if (handledOAuthRef.current) return;
    const googleStatus = searchParams.get('google');
    if (googleStatus === 'connected') {
      handledOAuthRef.current = true;
      toast.success('Google Sheets connected successfully!');
      const next = new URLSearchParams(searchParams);
      next.delete('google');
      next.delete('reason');
      setSearchParams(next, { replace: true });
    } else if (googleStatus === 'error') {
      handledOAuthRef.current = true;
      const reason = searchParams.get('reason') || 'OAuth failed';
      toast.error(`Google connection failed: ${reason}`);
      const next = new URLSearchParams(searchParams);
      next.delete('google');
      next.delete('reason');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleConnectGoogle = async () => {
    setConnecting(true);
    try {
      const { data } = await api.get('/integrations/google/auth-url');
      if (data?.url) {
        window.location.href = data.url;
      } else {
        toast.error('Unable to start Google OAuth.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Google OAuth is not configured yet.');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    setDisconnecting(true);
    try {
      await api.delete('/integrations/google');
      toast.success('Google Sheets disconnected.');
      revalidator.revalidate();
    } catch {
      toast.error('Failed to disconnect Google Sheets.');
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 32px 64px' }}>
      <div style={{ marginBottom: '24px' }}>
        <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-blue)' }}>
          CONNECTED APPS &amp; AUTOMATION
        </p>
        <h1 className="section-title" style={{ marginTop: '4px' }}>
          Integrations
        </h1>
        <p className="subtitle" style={{ marginTop: '6px' }}>
          Connect external apps to your FluxPay account using secure OAuth.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '18px',
        }}
      >
        <Card hover style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: 'rgba(48, 209, 88, 0.14)',
                  color: 'var(--accent-green)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <FileSpreadsheet size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '17px', fontWeight: 600 }}>Google Sheets</h2>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Connect your Google account via OAuth
                </p>
              </div>
            </div>

            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '980px',
                background: googleSheets.isConnected
                  ? 'rgba(48, 209, 88, 0.14)'
                  : 'var(--btn-sec-bg)',
                color: googleSheets.isConnected ? 'var(--accent-green)' : 'var(--text-secondary)',
                whiteSpace: 'nowrap',
              }}
            >
              {googleSheets.isConnected ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Link your Google Sheet with your email account so FluxPay can securely sync your payment
            records directly into your spreadsheet.
          </p>

          {googleSheets.isConnected ? (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(48, 209, 88, 0.08)',
                border: '1px solid rgba(48, 209, 88, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: 'var(--accent-green)' }}>
                <CheckCircle2 size={16} /> Google Account Connected
              </div>
              {googleSheets.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-primary)' }}>
                  <Mail size={14} color="var(--text-secondary)" />
                  <span className="mono">{googleSheets.email}</span>
                </div>
              )}
            </div>
          ) : null}

          <div style={{ marginTop: 'auto', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {googleSheets.isConnected ? (
              <>
                <Button variant="secondary" size="sm" loading={connecting} onClick={handleConnectGoogle}>
                  <ExternalLink size={14} /> Reconnect Account
                </Button>
                <Button variant="danger" size="sm" loading={disconnecting} onClick={handleDisconnectGoogle}>
                  <Unplug size={14} /> Disconnect
                </Button>
              </>
            ) : (
              <Button variant="primary" size="sm" loading={connecting} onClick={handleConnectGoogle}>
                <ExternalLink size={14} /> Connect with Google
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
