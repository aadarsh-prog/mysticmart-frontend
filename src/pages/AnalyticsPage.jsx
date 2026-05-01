import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { TrendingUp, IndianRupee, ShoppingBag, Package, CreditCard, Calendar } from 'lucide-react'
import { useOrders } from '../hooks/useOrders'
import { usePayments } from '../hooks/usePayments'
import { useProducts } from '../hooks/useProducts'
import { useDashboardStats } from '../hooks/useDashboard'
import LoadingPage from '../components/ui/LoadingPage'
import PageHeader from '../components/ui/PageHeader'
import { format, subDays, startOfDay } from 'date-fns'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

// Custom tooltip for charts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="glass rounded-xl px-3 py-2 text-xs shadow-xl border border-white/10">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-semibold">
            {p.name}: {typeof p.value === 'number' && p.name?.includes('₹') ? `₹${p.value.toLocaleString('en-IN')}` : p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState(7)
  const { data: stats, isLoading: statsLoading } = useDashboardStats()
  const { data: ordersData } = useOrders({ page: 0, size: 100, status: 'PAID' })
  const { data: paymentsData } = usePayments({ page: 0, size: 200, status: 'SUCCESS' })
  const { data: productsData } = useProducts({ page: 0, size: 100 })

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN')}`

  // ── Revenue by day (last N days) ──────────────────────────────────────────
  const revenueByDay = (() => {
    const days = Array.from({ length: dateRange }, (_, i) => {
      const date = subDays(new Date(), dateRange - 1 - i)
      const key = format(date, 'dd MMM')
      const dayStart = startOfDay(date).getTime()
      const dayEnd = dayStart + 86400000
      const revenue = (ordersData?.content || [])
        .filter(o => {
          const t = new Date(o.createdAt).getTime()
          return t >= dayStart && t < dayEnd
        })
        .reduce((s, o) => s + Number(o.totalPayable || 0), 0)
      return { day: key, '₹ Revenue': Math.round(revenue) }
    })
    return days
  })()

  // ── Payment mode breakdown ────────────────────────────────────────────────
  const paymentModeData = (() => {
    const modes = {}
    ;(paymentsData?.content || []).forEach(p => {
      const m = p.mode || 'OTHER'
      modes[m] = (modes[m] || 0) + Number(p.amount || 0)
    })
    return Object.entries(modes).map(([name, value]) => ({ name, value: Math.round(value) }))
  })()

  // ── Orders by status ──────────────────────────────────────────────────────
  const allOrders = ordersData?.content || []
  const orderStatusData = [
    { name: 'Paid', value: allOrders.filter(o => o.status === 'PAID').length, color: '#10b981' },
    { name: 'Draft', value: allOrders.filter(o => o.status === 'DRAFT').length, color: '#f59e0b' },
    { name: 'Failed', value: allOrders.filter(o => o.status === 'FAILED').length, color: '#ef4444' },
    { name: 'Cancelled', value: allOrders.filter(o => o.status === 'CANCELLED').length, color: '#64748b' },
  ].filter(d => d.value > 0)

  // ── Top products by revenue ───────────────────────────────────────────────
  const topProducts = (() => {
    const map = {}
    allOrders.forEach(order => {
      ;(order.items || []).forEach(item => {
        const k = item.productName || 'Unknown'
        map[k] = (map[k] || 0) + Number(item.lineTotal || 0)
      })
    })
    return Object.entries(map)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, value]) => ({ name: name.length > 16 ? name.slice(0, 16) + '…' : name, '₹ Revenue': Math.round(value) }))
  })()

  // ── GST collected ─────────────────────────────────────────────────────────
  const totalGst = allOrders.reduce((s, o) => s + Number(o.totalTax || 0), 0)
  const avgOrderValue = allOrders.length
    ? allOrders.reduce((s, o) => s + Number(o.totalPayable || 0), 0) / allOrders.length
    : 0

  if (statsLoading) return <LoadingPage />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Sales performance, revenue trends, and payment insights"
        action={
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-slate-400" />
            <select
              value={dateRange}
              onChange={e => setDateRange(Number(e.target.value))}
              className="input text-sm py-1.5 w-36"
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: fmt(stats?.totalRevenue), icon: IndianRupee, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: "Today's Revenue", value: fmt(stats?.revenueToday), icon: TrendingUp, color: 'text-blue-400', bg: 'bg-blue-500/10' },
          { label: 'Orders Paid', value: stats?.totalOrdersPaid || 0, icon: ShoppingBag, color: 'text-purple-400', bg: 'bg-purple-500/10' },
          { label: 'Avg Order Value', value: fmt(avgOrderValue), icon: CreditCard, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'GST Collected', value: fmt(totalGst), icon: Package, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
          { label: 'Low Stock Items', value: stats?.lowStockCount || 0, icon: Package, color: stats?.lowStockCount > 0 ? 'text-red-400' : 'text-slate-400', bg: stats?.lowStockCount > 0 ? 'bg-red-500/10' : 'bg-white/5' },
        ].map((kpi, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`glass rounded-2xl p-5 ${kpi.bg}`}
          >
            <div className={`w-9 h-9 rounded-xl ${kpi.bg} flex items-center justify-center mb-3`}>
              <kpi.icon size={18} className={kpi.color} />
            </div>
            <div className={`text-2xl font-bold ${kpi.color} mb-0.5`}>{kpi.value}</div>
            <div className="text-xs text-slate-500">{kpi.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Revenue trend chart */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="glass rounded-2xl p-6">
        <h2 className="font-semibold text-white mb-6">Revenue Trend — Last {dateRange} Days</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={revenueByDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false}
              tickFormatter={v => v >= 1000 ? `₹${(v/1000).toFixed(0)}k` : `₹${v}`} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="₹ Revenue" stroke="#3b82f6" strokeWidth={2.5}
              dot={{ fill: '#3b82f6', r: 4 }} activeDot={{ r: 6, strokeWidth: 0 }} />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Bottom row: top products + payment mode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Top products by revenue */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-6">
          <h2 className="font-semibold text-white mb-6">Top Products by Revenue</h2>
          {topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => v >= 1000 ? `₹${(v/1000).toFixed(0)}k` : `₹${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="₹ Revenue" fill="#3b82f6" radius={[0, 6, 6, 0]}>
                  {topProducts.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
              No sales data yet. Complete some paid orders to see analytics.
            </div>
          )}
        </motion.div>

        {/* Payment mode pie + order status */}
        <div className="space-y-4">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            className="glass rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-4">Payment Methods</h2>
            {paymentModeData.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={140} height={140}>
                  <PieChart>
                    <Pie data={paymentModeData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                      {paymentModeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {paymentModeData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-slate-300">{d.name}</span>
                      </div>
                      <span className="font-semibold text-white">₹{d.value.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-slate-500 text-sm">No payment data yet</div>
            )}
          </motion.div>

          {/* Order status breakdown */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="glass rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-4">Order Status Breakdown</h2>
            {orderStatusData.length > 0 ? (
              <div className="space-y-3">
                {orderStatusData.map(d => {
                  const total = orderStatusData.reduce((s, x) => s + x.value, 0)
                  const pct = total > 0 ? (d.value / total * 100).toFixed(0) : 0
                  return (
                    <div key={d.name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-300">{d.name}</span>
                        <span className="text-slate-400">{d.value} orders ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: 0.4 }}
                          className="h-full rounded-full"
                          style={{ background: d.color }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-24 flex items-center justify-center text-slate-500 text-sm">No order data yet</div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
