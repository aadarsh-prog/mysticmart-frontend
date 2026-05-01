import { useState } from 'react'
import { motion } from 'framer-motion'
import { ShoppingCart, Plus, Filter } from 'lucide-react'
import { useOrders } from '../hooks/useOrders'
import { useNavigate } from 'react-router-dom'
import { format, isValid } from 'date-fns'
import { useDebounce } from '../hooks/useDebounce'
import { useAuth } from '../context/AuthContext'
import PageHeader from '../components/ui/PageHeader'
import SearchInput from '../components/ui/SearchInput'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import EmptyState from '../components/ui/EmptyState'
import LoadingPage from '../components/ui/LoadingPage'

// FIX: Separated views so cashiers see only their actionable orders,
// not the full dump including DRAFT, FAILED, CANCELLED from every session.
// "Order History" = PAID (completed transactions)
// "Active Orders" = DRAFT + CONFIRMED (need attention / payment)
// Managers/Admin can see all via the status filter.

const TAB_CONFIG = [
  { label: 'Completed', status: 'PAID',      color: 'text-emerald-400 border-emerald-500' },
  { label: 'Pending',   status: 'DRAFT',     color: 'text-amber-400 border-amber-500' },
  { label: 'All',       status: '',           color: 'text-slate-300 border-white/30' },
]

export default function OrdersPage() {
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('PAID')   // FIX: default to PAID (completed) not all
  const [page, setPage] = useState(0)

  const debouncedSearch = useDebounce(search, 300)
  const { data, isLoading } = useOrders({
    search: debouncedSearch,
    status: activeTab || undefined,
    page,
    size: 20
  })

  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'dd MMM yy, hh:mm a') : '—' }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        subtitle={`${data?.totalElements || 0} ${activeTab ? activeTab.toLowerCase() : 'total'} orders`}
        action={
          <button onClick={() => navigate('/pos')} className="btn-primary">
            <Plus size={16} /> New Order
          </button>
        }
      />

      {/* Tab bar — fixes "why am I seeing DRAFT/FAILED in order history" */}
      <div className="flex items-center gap-1 p-1 glass rounded-xl w-fit">
        {TAB_CONFIG.map(tab => (
          <button
            key={tab.label}
            onClick={() => { setActiveTab(tab.status); setPage(0) }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.status
                ? 'bg-white/15 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
        {hasRole('MANAGER') && (
          <>
            {['CONFIRMED', 'FAILED', 'CANCELLED'].map(s => (
              <button
                key={s}
                onClick={() => { setActiveTab(s); setPage(0) }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === s ? 'bg-white/15 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </>
        )}
      </div>

      {/* FIX: Context-sensitive explanation */}
      {activeTab === 'PAID' && (
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Filter size={12} />
          Showing completed, paid orders. Switch to "Pending" to see orders waiting for payment.
        </div>
      )}
      {activeTab === 'DRAFT' && (
        <div className="text-xs text-amber-400/70 flex items-center gap-1.5">
          <Filter size={12} />
          These orders are in your cart / not yet paid. Open an order to complete payment.
        </div>
      )}
      {activeTab === '' && (
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Filter size={12} />
          Showing all orders including drafts, failed, and cancelled.
        </div>
      )}

      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/5 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={s => { setSearch(s); setPage(0) }} placeholder="Search customer..." className="flex-1 min-w-48" />
        </div>
        {isLoading ? <div className="p-8"><LoadingPage /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 bg-white/3">
                  {['Order ID', 'Customer', 'Items', 'Subtotal', 'Tax', 'Total', 'Status', 'Date', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.content?.map(o => (
                  <motion.tr key={o.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="border-b border-white/5 hover:bg-white/3 cursor-pointer transition-colors"
                    onClick={() => navigate(`/orders/${o.id}`)}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-400">#{o.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-200">{o.customerName || <span className="text-slate-500">Walk-in</span>}</td>
                    <td className="px-4 py-3 text-slate-400">{o.items?.length ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-300">₹{Number(o.subtotal || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-slate-500">₹{Number(o.totalTax || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-bold text-white">₹{Number(o.totalPayable || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button className="text-xs text-blue-400 hover:text-blue-300 font-medium whitespace-nowrap">
                        {o.status === 'DRAFT' ? 'Pay Now →' : 'View →'}
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {!data?.content?.length && (
              <EmptyState icon={ShoppingCart} title={activeTab === 'PAID' ? 'No completed orders' : 'No orders found'}
                message={activeTab === 'PAID' ? 'Completed orders will appear here after payment.' :
                  activeTab === 'DRAFT' ? 'No pending orders. Start a new bill from the Billing Counter.' :
                  'Try adjusting your filters.'} />
            )}
          </div>
        )}
        {data?.totalPages > 1 && (
          <div className="p-4 border-t border-white/5">
            <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} size={20} onChange={setPage} />
          </div>
        )}
      </div>
    </div>
  )
}
