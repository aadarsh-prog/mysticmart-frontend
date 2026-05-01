// IMPROVEMENT: Added dot indicator + more status codes, CANCELLED uses red not gray
const configs = {
  DRAFT:      { cls: 'bg-gray-500/20 text-gray-300',    dot: 'bg-gray-500' },
  CONFIRMED:  { cls: 'bg-blue-500/20 text-blue-300',    dot: 'bg-blue-400' },
  PAID:       { cls: 'bg-emerald-500/20 text-emerald-300', dot: 'bg-emerald-400' },
  FAILED:     { cls: 'bg-red-500/20 text-red-300',      dot: 'bg-red-400' },
  // BUG FIX: CANCELLED was styled same as DRAFT (gray) making them visually identical.
  CANCELLED:  { cls: 'bg-red-500/10 text-red-400',      dot: 'bg-red-500' },
  SUCCESS:    { cls: 'bg-emerald-500/20 text-emerald-300', dot: 'bg-emerald-400' },
  INITIATED:  { cls: 'bg-yellow-500/20 text-yellow-300', dot: 'bg-yellow-400' },
  PROCESSING: { cls: 'bg-blue-500/20 text-blue-300',    dot: 'bg-blue-400 animate-pulse' },
  REFUNDED:   { cls: 'bg-purple-500/20 text-purple-300', dot: 'bg-purple-400' },
  ACTIVE:     { cls: 'bg-emerald-500/20 text-emerald-300', dot: 'bg-emerald-400' },
  INACTIVE:   { cls: 'bg-gray-500/20 text-gray-400',    dot: 'bg-gray-500' },
  VOIDED:     { cls: 'bg-gray-500/20 text-gray-400',    dot: 'bg-gray-500' },
  PENDING:    { cls: 'bg-yellow-500/20 text-yellow-300', dot: 'bg-yellow-400 animate-pulse' },
}

export default function StatusBadge({ status }) {
  const config = configs[status] || { cls: 'bg-gray-500/20 text-gray-300', dot: 'bg-gray-500' }
  return (
    <span className={`badge font-medium ${config.cls} gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />
      {status?.replace(/_/g, ' ')}
    </span>
  )
}
