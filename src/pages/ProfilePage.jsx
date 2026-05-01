import { useAuth } from '../context/AuthContext'
import { LogOut, Mail, Shield, User, Phone, MapPin, Building } from 'lucide-react'
import RoleBadge from '../components/ui/RoleBadge'

export default function ProfilePage() {
  const { user, logout } = useAuth()

  // BUG FIX: ProfilePage called navigate('/login') after logout(), but logout() already
  // does window.location.href = '/login'. Double navigation caused a flash/error.
  // Also, toast.success after logout was unreliable since the component unmounts.
  // Simplified: just call logout().
  const handleLogout = () => logout()

  const fields = [
    { icon: Mail, label: 'Email', value: user?.email },
    { icon: Shield, label: 'Role', value: <RoleBadge role={user?.role} /> },
    { icon: Building, label: 'Department', value: user?.department || '—' },
    { icon: Phone, label: 'Phone', value: user?.phone || '—' },
    { icon: MapPin, label: 'Address', value: user?.address || '—' },
  ].filter(f => f.value !== '—' || ['Department', 'Phone'].includes(f.label))

  const initials = user?.fullName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-white mb-6">My Profile</h1>
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.fullName}</h2>
            <RoleBadge role={user?.role} />
          </div>
        </div>
        <div className="space-y-1">
          {fields.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0">
              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                <Icon size={15} className="text-slate-400" />
              </div>
              <div>
                <div className="text-xs text-slate-500">{label}</div>
                <div className="font-medium text-slate-200 mt-0.5">{value}</div>
              </div>
            </div>
          ))}
        </div>
        <button onClick={handleLogout} className="btn-danger w-full justify-center mt-6">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  )
}
