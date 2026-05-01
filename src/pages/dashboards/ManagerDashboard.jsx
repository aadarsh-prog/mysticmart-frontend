import { motion } from 'framer-motion'
import { IndianRupee, TrendingUp, AlertTriangle, Package, ShoppingBag } from 'lucide-react'
import { useDashboardStats } from '../../hooks/useDashboard'
import { useLowStockProducts } from '../../hooks/useProducts'
import { useOrders } from '../../hooks/useOrders'
import StatsCard from '../../components/ui/StatsCard'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingPage from '../../components/ui/LoadingPage'
import { useNavigate } from 'react-router-dom'
import { format, isValid } from 'date-fns'

export default function ManagerDashboard() {
  const navigate = useNavigate()
  const { data: stats, isLoading } = useDashboardStats()
  const { data: lowStock } = useLowStockProducts()
  const { data: recentOrders } = useOrders({ page: 0, size: 8 })

  if (isLoading) return <LoadingPage />

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN')}`
  // BUG FIX: Same date guard as AdminDashboard — format(new Date(undefined)) throws
  const fmtTime = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'hh:mm a') : '—' }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">Manager Dashboard</h1>
        <p className="text-slate-500 text-sm mt-0.5">Monitor store performance and inventory</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { title: 'Total Revenue', value: fmt(stats?.totalRevenue), icon: IndianRupee, color: 'green' },
          { title: "Today's Revenue", value: fmt(stats?.revenueToday), icon: TrendingUp, color: 'blue' },
          { title: 'Orders Paid', value: stats?.totalOrdersPaid || 0, icon: ShoppingBag, color: 'purple' },
          { title: 'Low Stock', value: stats?.lowStockCount || 0, icon: AlertTriangle, color: stats?.lowStockCount > 0 ? 'red' : 'green', onClick: () => navigate('/inventory') },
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
            <button onClick={() => navigate('/orders')} className="text-xs text-blue-400 font-medium">View all →</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b border-white/5 text-xs font-medium">
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders?.content?.map(o => (
                  <tr key={o.id} className="border-b border-white/5 hover:bg-white/3 cursor-pointer transition-colors"
                    onClick={() => navigate(`/orders/${o.id}`)}>
                    <td className="py-3">
                      <div className="font-medium text-slate-200">{o.customerName || 'Walk-in'}</div>
                      <div className="text-xs text-slate-500">#{o.id}</div>
                    </td>
                    <td className="py-3 text-slate-200 font-medium">{fmt(o.totalPayable)}</td>
                    <td className="py-3"><StatusBadge status={o.status} /></td>
                    <td className="py-3 text-slate-500">{fmtTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!recentOrders?.content?.length && <p className="text-sm text-slate-500 text-center py-8">No orders yet</p>}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Low Stock Alerts</h2>
            <button onClick={() => navigate('/inventory')} className="text-xs text-blue-400 font-medium">Restock →</button>
          </div>
          {lowStock?.length > 0 ? (
            <div className="space-y-3">
              {lowStock.slice(0, 8).map(p => (
                <div key={p.id} className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-slate-200 truncate max-w-[140px]">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.category || p.sku}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full"
                        style={{ width: `${Math.min(100, (p.stockQty / Math.max(p.reorderLevel, 1)) * 100)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-red-400 w-6 text-right">{p.stockQty}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Package size={32} className="text-emerald-400 mx-auto mb-2" />
              <p className="text-sm text-slate-500">All products stocked!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
