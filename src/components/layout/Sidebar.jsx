import { NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, ShoppingCart, CreditCard,
  FileText, Users, LogOut, Store, X, ChevronRight, Receipt, BarChart2
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { to: '/pos', icon: Receipt, label: 'Billing Counter', roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  // BUG FIX: Both "Billing Counter" and "Orders" used ShoppingCart icon — confusing.
  // Billing Counter now uses Receipt icon.
  { to: '/orders', icon: ShoppingCart, label: 'Orders', roles: ['ADMIN', 'MANAGER'] },
  { to: '/inventory', icon: Package, label: 'Inventory', roles: ['ADMIN', 'MANAGER'] },
  { to: '/payments', icon: CreditCard, label: 'Payments', roles: ['ADMIN', 'MANAGER'] },
  { to: '/invoices', icon: FileText, label: 'Invoices', roles: ['ADMIN', 'MANAGER'] },
  { to: '/employees', icon: Users, label: 'Employees', roles: ['ADMIN'] },
  { to: '/analytics', icon: BarChart2, label: 'Analytics', roles: ['ADMIN', 'MANAGER'] },
  // BUG FIX: '/records' nav item pointed to a route that doesn't exist in the router,
  // causing a blank page. Removed until the page is implemented.
]

export function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const userRole = user?.role || 'STAFF'
  const filtered = navItems.filter(item => item.roles.includes(userRole))
  const initials = user?.fullName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'MM'

  // BUG FIX: Sidebar animation used window.innerWidth check inside motion.aside animate prop
  // which doesn't react to window resize and breaks SSR. Fixed to use CSS-only approach
  // for the desktop state and motion only for the mobile drawer.
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Desktop sidebar — always visible, no motion needed */}
      <aside
        className="hidden lg:flex flex-col w-64 flex-shrink-0 h-full"
        style={{ background: 'rgba(15,23,42,0.97)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        <SidebarContent user={user} filtered={filtered} initials={initials} logout={logout} onClose={onClose} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 left-0 h-full w-64 z-50 flex flex-col lg:hidden"
            style={{ background: 'rgba(15,23,42,0.97)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
          >
            <SidebarContent user={user} filtered={filtered} initials={initials} logout={logout} onClose={onClose} showClose />
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}

function SidebarContent({ user, filtered, initials, logout, onClose, showClose }) {
  return (
    <>
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Store size={18} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">MysticMart</p>
              <p className="text-slate-500 text-xs">Store Management</p>
            </div>
          </div>
          {showClose && (
            <button onClick={onClose} className="text-slate-500 hover:text-white p-1"><X size={18} /></button>
          )}
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {filtered.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to} to={to}
            onClick={() => onClose?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-blue-400' : 'group-hover:text-slate-200'} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} className="text-blue-400" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/5">
        <NavLink
          to="/profile"
          onClick={() => onClose?.()}
          className="flex items-center gap-3 mb-3 px-2 py-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-200 text-xs font-medium truncate">{user?.fullName}</p>
            <p className="text-slate-500 text-xs">{user?.role}</p>
          </div>
        </NavLink>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all text-sm"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </>
  )
}
