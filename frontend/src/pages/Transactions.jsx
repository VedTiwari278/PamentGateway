import { useState } from 'react';
import { useLoaderData, useSearchParams, useRevalidator } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';

export default function Transactions() {
  const { transactions, pagination } = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const revalidator = useRevalidator();
  const toast = useToast();
  const [syncing, setSyncing] = useState(false);

  const handleSyncLinks = async () => {
    setSyncing(true);
    try {
      const { data } = await api.post('/merchant/sync-payment-links');
      if (data.updated > 0) {
        toast.success(`Synced ${data.updated} payment(s)!`);
      } else {
        toast.info(`Checked ${data.checked} pending link(s) — all up to date.`);
      }
      revalidator.revalidate();
    } catch {
      toast.error('Failed to sync payment links.');
    } finally {
      setSyncing(false);
    }
  };

  const currentStatus = searchParams.get('status') || 'ALL';
  const [search, setSearch] = useState(searchParams.get('search') || '');

  const currentPage = pagination?.page || 1;
  const totalPages = pagination?.totalPages || 1;
  const total = pagination?.total || 0;
  const limit = pagination?.limit || 10;

  const handleStatusChange = (nextStatus) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (nextStatus === 'ALL') {
      next.delete('status');
    } else {
      next.set('status', nextStatus);
    }
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (search.trim()) {
      next.set('search', search.trim());
    } else {
      next.delete('search');
    }
    setSearchParams(next);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return;
    const next = new URLSearchParams(searchParams);
    if (nextPage === 1) {
      next.delete('page');
    } else {
      next.set('page', String(nextPage));
    }
    setSearchParams(next);
  };

  const startItem = total === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, total);

  return (
    <div className="container" style={{ padding: '36px 22px 64px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 className="section-title">Transactions</h1>
        <p className="subtitle" style={{ marginTop: '6px' }}>
          Only payments processed through your personal API keys appear here.
        </p>
      </div>

      <Card style={{ marginBottom: '20px', padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['ALL', 'PAID', 'CREATED', 'FAILED', 'REFUNDED'].map((tab) => (
              <button
                key={tab}
                onClick={() => handleStatusChange(tab)}
                className={`btn btn-sm ${currentStatus === tab ? 'btn-dark' : 'btn-secondary'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px' }}>
            <input
              className="apple-input"
              style={{ width: '240px', padding: '8px 12px' }}
              placeholder="Search order or payment ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              Search
            </button>
            <button
              type="button"
              onClick={handleSyncLinks}
              disabled={syncing}
              className="btn btn-primary btn-sm"
            >
              <RefreshCw size={13} /> {syncing ? 'Syncing...' : 'Sync Links'}
            </button>
          </form>
        </div>
      </Card>

      <Card>
        {transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-secondary)' }}>
            No matching transactions found.
          </div>
        ) : (
          <>
            <div className="apple-table-wrap">
              <table className="apple-table">
                <thead>
                  <tr>
                    <th>Gateway</th>
                    <th>Order ID</th>
                    <th>Payment ID</th>
                    <th>Receipt</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td style={{ textTransform: 'capitalize', fontWeight: 500 }}>
                        {tx.provider || 'razorpay'}
                      </td>
                      <td className="mono">{tx.providerOrderId || tx.razorpayOrderId}</td>
                      <td className="mono">{tx.providerPaymentId || tx.razorpayPaymentId || '—'}</td>
                      <td className="mono">{tx.receipt || '—'}</td>
                      <td style={{ fontWeight: 600 }}>
                        ₹{(tx.amount / 100).toFixed(2)} {tx.currency}
                      </td>
                      <td>
                        <Badge status={tx.status} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(tx.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginTop: '18px',
                paddingTop: '16px',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Showing {startItem}–{endItem} of {total} payments
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="btn btn-secondary btn-sm"
                  style={{ opacity: currentPage <= 1 ? 0.45 : 1 }}
                >
                  <ChevronLeft size={14} /> Prev
                </button>

                <span style={{ fontSize: '13px', fontWeight: 500, padding: '0 6px' }}>
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="btn btn-secondary btn-sm"
                  style={{ opacity: currentPage >= totalPages ? 0.45 : 1 }}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
