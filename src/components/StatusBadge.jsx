const STATUS_STYLES = {
  pending:     'bg-amber-50 text-amber-700',
  assigned:    'bg-blue-50 text-blue-700',
  'in-progress': 'bg-indigo-50 text-indigo-700',
  resolved:    'bg-green-50 text-green-700',
  closed:      'bg-slate-100 text-slate-600',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-600'}`}>
      {status?.replace('-', ' ') || '—'}
    </span>
  )
}
