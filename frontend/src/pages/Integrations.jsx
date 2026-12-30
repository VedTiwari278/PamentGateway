import { useEffect, useRef, useState } from 'react';
import { useLoaderData, useSearchParams, useRevalidator } from 'react-router-dom';
import {
  FileSpreadsheet,
  CheckCircle2,
  ExternalLink,
  Unplug,
  Mail,
  Plus,
  Link2,
  UploadCloud,
  RefreshCw,
  X,
} from 'lucide-react';
import api, { API_ORIGIN } from '../api/client';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import CodeBlock from '../components/common/CodeBlock';

export default function Integrations() {
  const initialData = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const revalidator = useRevalidator();
  const toast = useToast();

  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [linkingSheet, setLinkingSheet] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [viewerOpen, setViewerOpen] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [sheetRows, setSheetRows] = useState([]);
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

  const handleCreateSheet = async () => {
    setCreatingSheet(true);
    try {
      const { data } = await api.post('/integrations/google/create-sheet', {
        title: 'FluxPay Payments',
      });
      toast.success(data.message || 'Google Sheet created!');
      revalidator.revalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create Google Sheet.');
    } finally {
      setCreatingSheet(false);
    }
  };

  const handleLinkSheet = async (e) => {
    e.preventDefault();
    if (!sheetUrlInput.trim()) return;
    setLinkingSheet(true);
    try {
      const { data } = await api.post('/integrations/google/link-sheet', {
        sheetUrl: sheetUrlInput.trim(),
      });
      toast.success(data.message || 'Google Sheet linked!');
      setSheetUrlInput('');
      revalidator.revalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to link Google Sheet.');
    } finally {
      setLinkingSheet(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data } = await api.post('/integrations/google/export');
      toast.success(data.message || 'Transactions exported!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenInApp = async () => {
    setViewerOpen(true);
    setLoadingSheet(true);
    try {
      const { data } = await api.get('/integrations/google/sheet-data');
      setSheetRows(Array.isArray(data.rows) ? data.rows : []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Google Sheet data.');
    } finally {
      setLoadingSheet(false);
    }
  };

  const spreadsheetUrl = googleSheets.spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${googleSheets.spreadsheetId}`
    : '';

  const apiOrigin = API_ORIGIN || window.location.origin.replace('5173', '5000');
  const sheetsApiBase = `${apiOrigin}/api/v1/sheets`;

  const statusSnippet = `// 1. Check connection status for your end-user in any software
const res = await fetch(
  "${sheetsApiBase}/status?externalUserId=" + user.id,
  { headers: { "x-public-key": "pk_live_your_public_key" } }
);
const { isConnected, email, eventSheets } = await res.json();`;

  const connectSnippet = `// 2. "Connect Google Sheet" button (each user connects their own Gmail)
const returnUrl = encodeURIComponent(window.location.origin + window.location.pathname);
const res = await fetch(
  "${sheetsApiBase}/connect-url?externalUserId=" + user.id + "&returnUrl=" + returnUrl,
  { headers: { "x-public-key": "pk_live_your_public_key" } }
);
const { url } = await res.json();
window.location.href = url; // Redirects back with ?google=connected&externalUserId=...`;

  const registerSnippet = `// 3. Create / register a dynamic event tab (run once per event per user)
await fetch("${sheetsApiBase}/events", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-public-key": "pk_live_your_public_key"
  },
  body: JSON.stringify({
    externalUserId: user.id,
    eventKey: "job_sheet",
    tabName: "JobSheets",
    headers: ["Date", "Job ID", "Customer", "Device", "Issue", "Status"]
  })
});`;

  const syncSnippet = `// 4. Auto-sync a row whenever an event happens in ANY software
await fetch("${sheetsApiBase}/sync", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-public-key": "pk_live_your_public_key"
  },
  body: JSON.stringify({
    externalUserId: user.id,
    event: "job_sheet",
    data: {
      "Date": "30/12/2026",
      "Job ID": "JOB-101",
      "Customer": "Rahul Sharma",
      "Device": "iPhone 13",
      "Issue": "Screen Replacement",
      "Status": "Pending"
    }
  })
});`;

  const rowsSnippet = `// 5. Read live rows from that user's event tab inside your software
const res = await fetch("${sheetsApiBase}/job_sheet/rows?externalUserId=" + user.id, {
  headers: { "x-public-key": "pk_live_your_public_key" }
});
const { rows } = await res.json();`;

  const frontendCardSnippet = `import { useEffect, useState } from "react";

const FLUXPAY_SHEETS_API = "${sheetsApiBase}";
const FLUXPAY_PUBLIC_KEY = "pk_live_your_public_key";

export default function GoogleSheetConnectCard({ userId }) {
  const [status, setStatus] = useState({ isConnected: false, email: "", eventSheets: [] });
  const [loading, setLoading] = useState(false);

  const loadStatus = async () => {
    const res = await fetch(
      \`\${FLUXPAY_SHEETS_API}/status?externalUserId=\${encodeURIComponent(userId)}\`,
      { headers: { "x-public-key": FLUXPAY_PUBLIC_KEY } }
    );
    const data = await res.json();
    if (data.success) setStatus(data);
  };

  useEffect(() => {
    if (userId) loadStatus();
  }, [userId]);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const returnUrl = encodeURIComponent(window.location.origin + window.location.pathname);
      const res = await fetch(
        \`\${FLUXPAY_SHEETS_API}/connect-url?externalUserId=\${encodeURIComponent(userId)}&returnUrl=\${returnUrl}\`,
        { headers: { "x-public-key": FLUXPAY_PUBLIC_KEY } }
      );
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 20, maxWidth: 420 }}>
      <h3>Google Sheets Sync</h3>
      <p>{status.isConnected ? \`Connected: \${status.email}\` : "Not connected yet"}</p>
      <button onClick={handleConnect} disabled={loading}>
        {loading ? "Redirecting..." : status.isConnected ? "Reconnect Google" : "Connect Google Sheet"}
      </button>
    </div>
  );
}`;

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
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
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
                  Auto-sync payments to your spreadsheet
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
            Link your Google Sheet with your email account so FluxPay can automatically append
            every verified payment record into your spreadsheet.
          </p>

          {googleSheets.isConnected && (
            <div
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: 'rgba(48, 209, 88, 0.08)',
                border: '1px solid rgba(48, 209, 88, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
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

              {googleSheets.spreadsheetId ? (
                <div
                  style={{
                    marginTop: '4px',
                    paddingTop: '10px',
                    borderTop: '1px solid rgba(48, 209, 88, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    Linked Sheet: <strong style={{ color: 'var(--text-primary)' }}>{googleSheets.spreadsheetName || 'FluxPay Payments'}</strong>
                    {' '}• Auto-sync active
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Button variant="secondary" size="sm" onClick={handleOpenInApp}>
                      <FileSpreadsheet size={14} /> Open Sheet
                    </Button>
                    <Button variant="primary" size="sm" loading={exporting} onClick={handleExport}>
                      <UploadCloud size={14} /> Sync Past Transactions
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: '4px',
                    paddingTop: '10px',
                    borderTop: '1px solid rgba(48, 209, 88, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <Button variant="primary" size="sm" loading={creatingSheet} onClick={handleCreateSheet}>
                    <Plus size={14} /> Create FluxPay Sheet
                  </Button>
                  <form onSubmit={handleLinkSheet} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      className="apple-input"
                      style={{ flex: 1, minWidth: '180px', padding: '8px 12px', fontSize: '12.5px' }}
                      placeholder="Or paste Sheet URL / ID..."
                      value={sheetUrlInput}
                      onChange={(e) => setSheetUrlInput(e.target.value)}
                    />
                    <Button type="submit" variant="secondary" size="sm" loading={linkingSheet}>
                      <Link2 size={14} /> Link
                    </Button>
                  </form>
                </div>
              )}
            </div>
          )}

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

      <Card style={{ marginTop: '22px' }}>
        <div style={{ marginBottom: '14px' }}>
          <p style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--accent-blue)', letterSpacing: '0.06em' }}>
            UNIVERSAL SHEETS SYNC API
          </p>
          <h2 style={{ fontSize: '18px', fontWeight: 600, marginTop: '2px' }}>
            Integrate Google Sheets into any CRM or Software
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Once connected above, call these APIs from any project (Job Sheets, Sales, Billing, Inventory) using your{' '}
            <span className="mono">x-public-key</span>.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <CodeBlock title="1. Check User Connection Status (GET /api/v1/sheets/status)" language="javascript" code={statusSnippet} />
          <CodeBlock title="2. Connect User's Own Google Sheet (GET /api/v1/sheets/connect-url)" language="javascript" code={connectSnippet} />
          <CodeBlock title="3. Register Dynamic Event Tab (POST /api/v1/sheets/events)" language="javascript" code={registerSnippet} />
          <CodeBlock title="4. Auto-Sync Event Row (POST /api/v1/sheets/sync)" language="javascript" code={syncSnippet} />
          <CodeBlock title="5. Read Live Rows (GET /api/v1/sheets/:event/rows)" language="javascript" code={rowsSnippet} />
          <CodeBlock title="6. Ready-to-Use React Component (GoogleSheetConnectCard.jsx)" language="jsx" code={frontendCardSnippet} />
        </div>
      </Card>

      {viewerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 110,
          }}
        >
          <Card
            style={{
              width: '100%',
              maxWidth: '1040px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '14px',
              }}
            >
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                  {googleSheets.spreadsheetName || 'FluxPay Payments'}
                </h2>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Live in-app Google Sheet viewer • {Math.max(0, sheetRows.length - 1)} row(s)
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Button variant="secondary" size="sm" loading={loadingSheet} onClick={handleOpenInApp}>
                  <RefreshCw size={14} /> Refresh
                </Button>
                {spreadsheetUrl && (
                  <a href={spreadsheetUrl} target="_blank" rel="noreferrer">
                    <Button variant="secondary" size="sm">
                      <ExternalLink size={14} /> Google Sheets
                    </Button>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setViewerOpen(false)}
                  aria-label="Close sheet viewer"
                  style={{
                    background: 'var(--btn-sec-bg)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="apple-table-wrap" style={{ overflowY: 'auto', flex: 1 }}>
              {loadingSheet ? (
                <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>
                  Loading sheet rows...
                </div>
              ) : sheetRows.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>
                  This sheet is empty. Click &ldquo;Sync Past Transactions&rdquo; to populate it.
                </div>
              ) : (
                <table className="apple-table">
                  <thead>
                    <tr>
                      {sheetRows[0].map((header, idx) => (
                        <th key={idx}>{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sheetRows.slice(1).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {sheetRows[0].map((_, cIdx) => (
                          <td key={cIdx} className={cIdx === 2 || cIdx === 3 ? 'mono' : undefined}>
                            {row[cIdx] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
