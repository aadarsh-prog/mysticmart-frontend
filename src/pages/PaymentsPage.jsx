import { useState } from 'react'
import { motion } from 'framer-motion'
import { CreditCard, Filter } from 'lucide-react'
import { usePayments, useRefundPayment } from '../hooks/usePayments'
import { useAuth } from '../context/AuthContext'
import { format, isValid } from 'date-fns'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import EmptyState from '../components/ui/EmptyState'
import LoadingPage from '../components/ui/LoadingPage'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useNavigate } from 'react-router-dom'

// FIX: Payment history defaults to SUCCESS only.
// FAILED and INITIATED payments are operational noise — the cashier
// doesn't need to see them in the regular list. Managers can see all.

const PAYMENT_STATUS_TABS = [
  { label: 'Successful', status: 'SUCCESS' },
  { label: 'Failed',     status: 'FAILED' },
  { label: 'Refunded',   status: 'REFUNDED' },
  { label: 'All',        status: '' },
]

export default function PaymentsPage() {
  const { hasRole } = useAuth()
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const [statusFilter, setStatusFilter] = useState('SUCCESS') // FIX: default SUCCESS
  const [refunding, setRefunding] = useState(null)
  const { data, isLoading } = usePayments({ page, size: 20, status: statusFilter || undefined })
  const refund = useRefundPayment()

  const PAY_MODE_ICONS = { CASH: '💵', CARD: '💳', UPI: '📱', WALLET: '👛', SPLIT: '🔀' }
  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'dd MMM yy, hh:mm a') : '—' }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payment Transactions"
        subtitle={`${data?.totalElements || 0} ${statusFilter ? statusFilter.toLowerCase() : 'total'} transactions`}
      />

      {/* Status tabs — FIX: defaults to SUCCESS so failed are hidden by default */}
      <div className="flex items-center gap-1 p-1 glass rounded-xl w-fit">
        {PAYMENT_STATUS_TABS.map(tab => (
          <button
            key={tab.label}
            onClick={() => { setStatusFilter(tab.status); setPage(0) }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              statusFilter === tab.status
                ? 'bg-white/15 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* FIX: Contextual explanation */}
      {statusFilter === 'SUCCESS' && (
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Filter size={12} />
          Showing successful payments only. Switch to "Failed" to see failed attempts or "All" for everything.
        </div>
      )}
      {statusFilter === 'FAILED' && (
        <div className="text-xs text-amber-400/70 flex items-center gap-1.5">
          <Filter size={12} />
          Failed payment attempts. Open the order to retry or cancel.
        </div>
      )}

      <div className="glass rounded-2xl overflow-hidden">
        {isLoading ? <div className="p-8"><LoadingPage /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 bg-white/3">
                  {['Order', 'Amount', 'Mode', 'Status', 'Split Details', 'Gateway ID', 'Date', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.content?.map(p => (
                  <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="border-b border-white/5 hover:bg-white/3 cursor-pointer transition-colors"
                    onClick={() => navigate(`/orders/${p.orderId}`)}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-400">#{p.orderId}</td>
                    <td className="px-4 py-3 font-semibold text-white">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span className="badge bg-white/10 text-slate-300">
                        {PAY_MODE_ICONS[p.mode] || ''} {p.mode}
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    {/* FIX: Show split breakdown if mode is SPLIT */}
                    <td className="px-4 py-3">
                      {p.mode === 'SPLIT' && p.splits?.length > 0 ? (
                        <div className="text-xs text-slate-400 space-y-0.5">
                          {p.splits.map((s, i) => (
                            <div key={i}>{PAY_MODE_ICONS[s.mode]} {s.mode}: ₹{Number(s.amount).toLocaleString('en-IN')}</div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 max-w-32 truncate">
                      {p.gatewayPaymentId || (p.mode === 'CASH' ? '— Cash —' : '—')}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {fmtDate(p.paidAt || p.createdAt)}
                    </td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      {p.status === 'SUCCESS' && hasRole('ADMIN') && (
                        <button onClick={() => setRefunding(p)} className="text-xs text-red-400 hover:text-red-300 font-medium">
                          Refund
                        </button>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {!data?.content?.length && (
              <EmptyState icon={CreditCard}
                title={statusFilter === 'SUCCESS' ? 'No successful payments yet' : statusFilter === 'FAILED' ? 'No failed payments' : 'No payment transactions'}
                message={statusFilter === 'SUCCESS' ? 'Completed payments appear here.' : 'Payments appear here after processing.'} />
            )}
          </div>
        )}
        {data?.totalPages > 1 && (
          <div className="p-4 border-t border-white/5">
            <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} size={20} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!refunding}
        title="Refund Payment"
        message={`Refund ₹${Number(refunding?.amount || 0).toLocaleString('en-IN')} for Order #${refunding?.orderId}? This cannot be undone.`}
        confirmLabel="Issue Refund"
        onConfirm={async () => { await refund.mutateAsync(refunding.id); setRefunding(null) }}
        onCancel={() => setRefunding(null)}
      />
    </div>
  )
}
