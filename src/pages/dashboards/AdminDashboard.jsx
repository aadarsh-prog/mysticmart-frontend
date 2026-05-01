import { motion } from 'framer-motion'
import { IndianRupee, ShoppingBag, AlertTriangle, TrendingUp, Package } from 'lucide-react'
import { useDashboardStats } from '../../hooks/useDashboard'
import { useLowStockProducts } from '../../hooks/useProducts'
import { useOrders } from '../../hooks/useOrders'
import { useEmployees } from '../../hooks/useEmployees'
import { usePayments } from '../../hooks/usePayments'
import StatsCard from '../../components/ui/StatsCard'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingPage from '../../components/ui/LoadingPage'
import { format, isValid } from 'date-fns'
import { useNavigate } from 'react-router-dom'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { data: stats, isLoading } = useDashboardStats()
  const { data: lowStock } = useLowStockProducts()
  const { data: recentOrders } = useOrders({ page: 0, size: 6 })
  const { data: employees } = useEmployees({ page: 0, size: 5 })
  const { data: payments } = usePayments({ page: 0, size: 5 })

  if (isLoading) return <LoadingPage />

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN')}`
  // BUG FIX: format(new Date(undefined)) throws — guard with isValid check
  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'dd MMM, hh:mm a') : '—' }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
        <p className="text-slate-500 text-sm mt-0.5">Complete store performance at a glance</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { title: 'Total Revenue', value: fmt(stats?.totalRevenue), icon: IndianRupee, color: 'green', subtitle: 'All time paid orders' },
          { title: "Today's Revenue", value: fmt(stats?.revenueToday), icon: TrendingUp, color: 'blue', subtitle: 'Paid today' },
          { title: 'Orders Paid', value: stats?.totalOrdersPaid || 0, icon: ShoppingBag, color: 'purple', subtitle: 'Completed transactions' },
          { title: 'Low Stock Alerts', value: stats?.lowStockCount || 0, icon: AlertTriangle, color: stats?.lowStockCount > 0 ? 'red' : 'green', subtitle: 'Products need restocking', onClick: () => navigate('/inventory') },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <StatsCard {...s} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Recent Orders */}
        <div className="xl:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Orders</h2>
            <button onClick={() => navigate('/orders')} className="text-xs text-blue-400 hover:text-blue-300 font-medium">View all →</button>
          </div>
          <div className="space-y-1">
            {recentOrders?.content?.map(order => (
              <div key={order.id} onClick={() => navigate(`/orders/${order.id}`)}
                className="flex items-center justify-between py-3 px-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors">
                <div>
                  <div className="text-sm font-medium text-slate-200">{order.customerName || 'Walk-in Customer'}</div>
                  <div className="text-xs text-slate-500">#{order.id} • {fmtDate(order.createdAt)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-white">{fmt(order.totalPayable)}</span>
                  <StatusBadge status={order.status} />
                </div>
              </div>
            ))}
            {!recentOrders?.content?.length && <p className="text-sm text-slate-500 text-center py-6">No orders yet</p>}
          </div>
        </div>

        {/* Low Stock */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Low Stock</h2>
            <button onClick={() => navigate('/inventory')} className="text-xs text-blue-400 font-medium">Manage →</button>
          </div>
          <div className="space-y-2">
            {lowStock?.slice(0, 6).map(p => (
              <div key={p.id} className="flex items-center justify-between py-2">
                <div>
                  <div className="text-sm font-medium text-slate-200 truncate max-w-[140px]">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.sku}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-red-400">{p.stockQty}</div>
                  <div className="text-xs text-slate-500">/ {p.reorderLevel} min</div>
                </div>
              </div>
            ))}
            {!lowStock?.length && (
              <div className="text-center py-6">
                <Package size={28} className="text-emerald-400 mx-auto mb-2" />
                <p className="text-sm text-slate-500">All stocked well!</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Staff Members */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Staff Members</h2>
            <button onClick={() => navigate('/employees')} className="text-xs text-blue-400 font-medium">Manage →</button>
          </div>
          <div className="space-y-2">
            {employees?.content?.map(e => (
              <div key={e.id} className="flex items-center gap-3 py-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {e.fullName?.charAt(0)?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-200 truncate">{e.fullName}</div>
                  <div className="text-xs text-slate-500">{e.department || e.email}</div>
                </div>
                <span className={`badge text-xs ${
                  e.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-300' :
                  e.role === 'MANAGER' ? 'bg-blue-500/20 text-blue-300' :
                  'bg-gray-500/20 text-gray-300'
                }`}>{e.role}</span>
              </div>
            ))}
            {!employees?.content?.length && <p className="text-sm text-slate-500 text-center py-6">No employees yet</p>}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Payments</h2>
            <button onClick={() => navigate('/payments')} className="text-xs text-blue-400 font-medium">View all →</button>
          </div>
          <div className="space-y-2">
            {payments?.content?.slice(0, 5).map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 cursor-pointer hover:bg-white/3 px-2 rounded-xl transition-colors"
                onClick={() => navigate(`/orders/${p.orderId}`)}>
                <div>
                  <div className="text-sm font-medium text-slate-200">{p.mode}</div>
                  <div className="text-xs text-slate-500">Order #{p.orderId}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-white">{fmt(p.amount)}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
            {!payments?.content?.length && <p className="text-sm text-slate-500 text-center py-6">No payments yet</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
