import { motion } from 'framer-motion'
import { ShoppingCart, Receipt, CheckCircle, Clock, Plus } from 'lucide-react'
import { useOrders } from '../../hooks/useOrders'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from '../../components/ui/StatusBadge'
import { useNavigate } from 'react-router-dom'
import { format, isValid, isToday } from 'date-fns'

export default function CashierDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: myOrders } = useOrders({ page: 0, size: 20 })

  // BUG FIX: Dashboard was showing "today" stats but useOrders returns ALL orders.
  // Stats should be filtered to today only. Added isToday filter.
  const allOrders = myOrders?.content || []
  const todayOrders = allOrders.filter(o => o.createdAt && isToday(new Date(o.createdAt)))

  const paidToday = todayOrders.filter(o => o.status === 'PAID').length
  const pendingOrders = allOrders.filter(o => ['DRAFT', 'CONFIRMED'].includes(o.status)).length
  const totalCollected = todayOrders.filter(o => o.status === 'PAID').reduce((s, o) => s + Number(o.totalPayable || 0), 0)

  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'hh:mm a, dd MMM') : '—' }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">Cashier Station</h1>
        <p className="text-slate-500 text-sm mt-0.5">Welcome, {user?.fullName?.split(' ')[0]}! Ready to serve customers.</p>
      </motion.div>

      {/* New Bill CTA */}
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
        whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
        onClick={() => navigate('/pos')}
        className="glass rounded-2xl p-8 cursor-pointer border-2 border-dashed border-blue-500/30 hover:border-blue-500/60 transition-all group">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
            <ShoppingCart size={36} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">Start New Bill</h2>
            <p className="text-slate-400">Scan products or search by name to create a new order</p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-blue-400 font-medium text-sm">
              <Plus size={14} /> Open Billing Counter
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Bills Today", value: paidToday, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Pending', value: pendingOrders, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Collected Today', value: `₹${totalCollected.toLocaleString('en-IN')}`, icon: Receipt, color: 'text-blue-400', bg: 'bg-blue-500/10' },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
            className={`glass rounded-2xl p-5 ${s.bg}`}>
            <s.icon size={22} className={`${s.color} mb-3`} />
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-sm text-slate-400 mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Orders</h2>
        </div>
        <div className="space-y-1">
          {allOrders.slice(0, 10).map(o => (
            <div key={o.id} onClick={() => navigate(`/orders/${o.id}`)}
              className="flex items-center justify-between py-3 px-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors">
              <div>
                <div className="text-sm font-medium text-slate-200">{o.customerName || 'Walk-in'}</div>
                <div className="text-xs text-slate-500">#{o.id} • {fmtDate(o.createdAt)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-white">₹{Number(o.totalPayable || 0).toLocaleString('en-IN')}</span>
                <StatusBadge status={o.status} />
              </div>
            </div>
          ))}
          {!allOrders.length && (
            <p className="text-sm text-slate-500 text-center py-8">No orders yet today</p>
          )}
        </div>
      </div>
    </div>
  )
}
