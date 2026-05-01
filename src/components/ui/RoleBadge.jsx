const configs = {
  ADMIN:   'bg-purple-500/20 text-purple-300 border border-purple-500/20',
  MANAGER: 'bg-blue-500/20 text-blue-300 border border-blue-500/20',
  STAFF:   'bg-slate-500/20 text-slate-300 border border-slate-500/20',
}
// IMPROVEMENT: Show role labels that match the UI (Cashier instead of STAFF)
const labels = { ADMIN: 'Admin', MANAGER: 'Manager', STAFF: 'Cashier' }

export default function RoleBadge({ role }) {
  return (
    <span className={`badge font-medium ${configs[role] || 'bg-gray-500/20 text-gray-300'}`}>
      {labels[role] || role}
    </span>
  )
}
