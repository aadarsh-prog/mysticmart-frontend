import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Store, Eye, EyeOff, ShoppingCart, Package, Users, TrendingUp } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
})

const features = [
  { icon: ShoppingCart, text: 'Smart Billing Counter' },
  { icon: Package,      text: 'Real-time Inventory' },
  { icon: Users,        text: 'Employee Management' },
  { icon: TrendingUp,   text: 'Sales Analytics' },
]

const demoAccounts = [
  { role: 'Admin',   email: 'admin@mysticmart.com',   password: 'admin123' },
  { role: 'Manager', email: 'manager@mysticmart.com', password: 'manager123' },
  { role: 'Cashier', email: 'cashier@mysticmart.com', password: 'cashier123' },
]

function PasswordField({ register, errors }) {
  const [show, setShow] = useState(false)
  return (
    <>
      <div className="relative">
        <input
          {...register('password')}
          type={show ? 'text' : 'password'}
          placeholder="••••••••"
          className="input pr-10"
          autoComplete="current-password"
        />
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
    </>
  )
}

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // BUG FIX: Already-authenticated users visiting /login were shown the login form
  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })
  const watchedEmail = watch('email', '')

  const onSubmit = async (values) => {
    try {
      const u = await login(values.email, values.password)
      const firstName = u?.fullName?.split(' ')[0] || u?.email?.split('@')[0] || 'there'
      toast.success(`Welcome back, ${firstName}!`)
      // IMPROVEMENT: Redirect back to the page they were trying to visit before login
      const from = location.state?.from?.pathname || '/dashboard'
      navigate(from, { replace: true })
    } catch (e) {
      toast.error(e.response?.data?.message || e.message || 'Login failed')
    }
  }

  const fillDemo = (acc) => {
    setValue('email', acc.email, { shouldValidate: true })
    setValue('password', acc.password, { shouldValidate: true })
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <motion.div
        initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
        className="hidden lg:flex flex-col justify-between w-1/2 p-12"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <Store size={20} className="text-white" />
          </div>
          <div>
            <div className="text-white font-bold text-xl">MysticMart</div>
            <div className="text-slate-400 text-xs">Store Management System</div>
          </div>
        </div>
        <div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Manage your store<br />
            <span className="text-blue-400">smarter, faster.</span>
          </h2>
          <p className="text-slate-400 text-base mb-10">
            Complete retail management with real-time billing, inventory, and analytics.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {features.map((f, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <f.icon size={14} className="text-blue-400" />
                </div>
                <span className="text-slate-300 text-sm">{f.text}</span>
              </motion.div>
            ))}
          </div>
        </div>
        {/* BUG FIX: Hardcoded 2024 copyright year */}
        <div className="text-slate-500 text-xs">© {new Date().getFullYear()} MysticMart. All rights reserved.</div>
      </motion.div>

      {/* Right panel — form */}
      <motion.div
        initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
        className="flex-1 flex items-center justify-center p-8" style={{ background: '#0f172a' }}
      >
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Store size={16} className="text-white" />
            </div>
            <span className="font-bold text-white">MysticMart</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-1">Welcome back</h1>
            <p className="text-slate-400 text-sm">Sign in to your MysticMart account</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input {...register('email')} type="email" placeholder="you@mysticmart.com" className="input" autoComplete="email" />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <PasswordField register={register} errors={errors} />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center py-3 text-base">
              {isSubmitting
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in...</>
                : 'Sign In'
              }
            </button>
          </form>

          <div className="mt-8">
            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center">
                <span className="text-xs text-slate-500 px-3" style={{ background: '#0f172a' }}>Demo accounts</span>
              </div>
            </div>
            <div className="space-y-2">
              {demoAccounts.map(acc => {
                const isActive = watchedEmail === acc.email
                return (
                  <motion.button
                    key={acc.role}
                    whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all text-left border ${
                      isActive
                        ? 'border-blue-500/40 bg-blue-500/10'
                        : 'border-white/5 glass hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-200">{acc.role}</div>
                      <div className="text-xs text-slate-500">{acc.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="badge bg-white/10 text-slate-400 text-xs font-mono">{acc.password}</span>
                      {isActive && <span className="text-xs text-blue-400 font-bold">✓</span>}
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
