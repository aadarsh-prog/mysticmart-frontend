import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu, Bell } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useLowStockProducts } from '../../hooks/useProducts'
import { useAuth } from '../../context/AuthContext'

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { hasRole } = useAuth()
  // IMPROVEMENT: Only fetch low-stock for managers/admins who can act on it
  const { data: lowStock } = useLowStockProducts({ enabled: hasRole('MANAGER') })
  const lowStockCount = lowStock?.length || 0
  const navigate = useNavigate()

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header
          className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0"
          style={{ background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(12px)' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            {/* IMPROVEMENT: Clicking the bell navigates to inventory */}
            {lowStockCount > 0 && hasRole('MANAGER') && (
              <div className="relative">
                <button
                  onClick={() => navigate('/inventory')}
                  className="p-2 rounded-xl glass hover:bg-white/10 transition-all text-amber-400"
                  title={`${lowStockCount} low stock alert${lowStockCount > 1 ? 's' : ''}`}
                >
                  <Bell size={18} />
                </button>
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold pointer-events-none">
                  {lowStockCount > 9 ? '9+' : lowStockCount}
                </span>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="p-6 min-h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
