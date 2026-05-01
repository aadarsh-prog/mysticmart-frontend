// NOTE: This component exists but is not used by AppLayout (which has its own inline header).
// Keeping it here for potential future use or alternative layouts.
import { Menu } from 'lucide-react'
import { useLocation, useNavigate, NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/inventory': 'Inventory',
  '/orders':    'Orders',
  '/payments':  'Payments',
  '/invoices':  'Invoices',
  '/employees': 'Employees',
  '/pos':       'Billing Counter',
  '/profile':   'My Profile',
}

export default function TopBar({ onMenuClick }) {
  const location = useLocation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const title = pageTitles[location.pathname] || 'MysticMart'
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <header className="h-16 border-b border-white/5 flex items-center px-6 gap-4 flex-shrink-0" style={{ background: 'rgba(15,23,42,0.8)' }}>
      <button onClick={onMenuClick} className="lg:hidden p-2 rounded-lg hover:bg-white/5 text-slate-400 transition-colors">
        <Menu size={20} />
      </button>
      <div className="flex-1 min-w-0">
        <h1 className="text-lg font-semibold text-white">{title}</h1>
        <p className="text-xs text-slate-500 hidden sm:block">{greeting}, {user?.fullName?.split(' ')[0]}!</p>
      </div>
      <NavLink to="/profile">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:ring-2 hover:ring-blue-400/50 transition-all">
          {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
        </div>
      </NavLink>
    </header>
  )
}
