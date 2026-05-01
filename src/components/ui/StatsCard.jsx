import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'

export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'blue', trend, onClick }) {
  const colors = {
    blue:   { glow: 'glow-blue',  icon: 'bg-blue-600',    text: 'text-blue-400' },
    green:  { glow: 'glow-green', icon: 'bg-emerald-600', text: 'text-emerald-400' },
    purple: { glow: '',           icon: 'bg-purple-600',  text: 'text-purple-400' },
    amber:  { glow: 'glow-amber', icon: 'bg-amber-600',   text: 'text-amber-400' },
    red:    { glow: '',           icon: 'bg-red-600',     text: 'text-red-400' },
  }
  const c = colors[color] || colors.blue

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`glass rounded-2xl p-6 ${c.glow} ${onClick ? 'cursor-pointer select-none' : ''}`}
      onClick={onClick}
      // IMPROVEMENT: Keyboard accessible if onClick is provided
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick() } : undefined}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl ${c.icon} flex items-center justify-center shadow-sm flex-shrink-0`}>
          {Icon && <Icon size={20} className="text-white" />}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg ${
            trend >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
          }`}>
            {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      {/* BUG FIX: Value was undefined-safe but showed "₹0" for unloaded data —
          show a subtle loading state instead */}
      <div className={`text-2xl font-bold ${c.text} mb-0.5 min-h-[2rem]`}>
        {value ?? <span className="inline-block w-20 h-6 rounded skeleton" />}
      </div>
      <div className="text-sm font-medium text-slate-300">{title}</div>
      {subtitle && <div className="text-xs text-slate-500 mt-0.5">{subtitle}</div>}
    </motion.div>
  )
}
