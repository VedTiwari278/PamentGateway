export default function Badge({ status }) {
  const normalized = (status || '').toUpperCase();

  const map = {
    PAID: { cls: 'badge-paid', label: 'Paid' },
    CREATED: { cls: 'badge-created', label: 'Created' },
    FAILED: { cls: 'badge-failed', label: 'Failed' },
    REFUNDED: { cls: 'badge-refunded', label: 'Refunded' },
  };

  const config = map[normalized] || { cls: 'badge-created', label: status };

  return <span className={`badge ${config.cls}`}>{config.label}</span>;
}
