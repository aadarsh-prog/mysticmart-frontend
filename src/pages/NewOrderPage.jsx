import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Minus, Plus, X, ShoppingCart, User, Percent, Tag, ArrowRight, Scan } from 'lucide-react'
import { useProducts } from '../hooks/useProducts'
import { useCreateOrder } from '../hooks/useOrders'
import { useNavigate } from 'react-router-dom'
import { useDebounce } from '../hooks/useDebounce'
import toast from 'react-hot-toast'

export default function NewOrderPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [cart, setCart] = useState([])
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '' })
  const [discount, setDiscount] = useState(0)
  const [interState, setInterState] = useState(false)
  const createOrder = useCreateOrder()
  const searchRef = useRef(null)
  const resultsRef = useRef(null)

  // IMPROVEMENT: Debounce search to avoid API hammering on every keystroke
  const debouncedSearch = useDebounce(search, 300)
  const { data: results } = useProducts({ search: debouncedSearch.length > 1 ? debouncedSearch : '', size: 8 })

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (!searchRef.current?.contains(e.target) && !resultsRef.current?.contains(e.target)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const addToCart = useCallback((product) => {
    if (product.stockQty === 0) { toast.error('Out of stock'); return }
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id)
      if (existing) {
        if (existing.quantity >= product.stockQty) { toast.error(`Max stock: ${product.stockQty}`); return prev }
        return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      }
      return [...prev, { product, quantity: 1 }]
    })
    setSearch('')
    setShowResults(false)
    toast.success(`${product.name} added`, { duration: 1500, icon: '🛒' })
  }, [])

  const updateQty = useCallback((productId, qty) => {
    if (qty < 1) { removeFromCart(productId); return }
    setCart(prev => prev.map(i => {
      if (i.product.id !== productId) return i
      if (qty > i.product.stockQty) { toast.error(`Max: ${i.product.stockQty}`); return i }
      return { ...i, quantity: qty }
    }))
  }, [])

  const removeFromCart = useCallback((productId) => {
    setCart(prev => prev.filter(i => i.product.id !== productId))
  }, [])

  // BUG FIX: Tax was computed client-side but never sent to the server.
  // The backend calculates tax based on each product's gstPercent.
  // Client-side taxPercent select was misleading — removed it.
  // The backend owns tax calculation; we just show subtotal + discount.
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const discountAmt = Math.min(Number(discount) || 0, subtotal)

  // BUG FIX: Validate customer email format before submission
  const validateCustomer = () => {
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      toast.error('Invalid customer email format')
      return false
    }
    if (customer.phone && !/^\d{10}$/.test(customer.phone.replace(/\s/g, ''))) {
      toast.error('Phone should be 10 digits')
      return false
    }
    return true
  }

  const handleCreateOrder = async () => {
    if (!cart.length) { toast.error('Cart is empty'); return }
    if (!validateCustomer()) return
    try {
      const order = await createOrder.mutateAsync({
        customerName: customer.name || undefined,
        customerEmail: customer.email || undefined,
        customerPhone: customer.phone || undefined,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity })),
        discountAmount: discountAmt,
        interState,
      })
      navigate(`/orders/${order.id}`)
    } catch {}
  }

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0)

  return (
    <div className="h-[calc(100vh-10rem)] flex gap-4">
      {/* Left: Product Search + Cart */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-3 mb-4">
          <h1 className="text-xl font-bold text-white">Billing Counter</h1>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-medium">
            <Scan size={12} /> Ready
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4" ref={searchRef}>
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setShowResults(true) }}
            onFocus={() => setShowResults(true)}
            placeholder="Search product name or SKU..."
            className="input pl-11 text-base py-3"
            autoComplete="off"
          />
          {search && (
            <button onClick={() => { setSearch(''); setShowResults(false) }} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
              <X size={16} />
            </button>
          )}
          <AnimatePresence>
            {showResults && debouncedSearch.length > 1 && (
              <motion.div
                ref={resultsRef}
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute z-20 top-full left-0 right-0 mt-1 glass-light rounded-2xl shadow-xl overflow-hidden"
              >
                {results?.content?.length > 0 ? results.content.map(p => (
                  <button key={p.id} onClick={() => addToCart(p)}
                    disabled={p.stockQty === 0}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/10 text-left transition-colors border-b border-white/5 last:border-0 disabled:opacity-60 disabled:cursor-not-allowed">
                    <div>
                      <div className="font-medium text-slate-200 text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.sku} • {p.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-white text-sm">₹{Number(p.price).toLocaleString('en-IN')}</div>
                      <div className={`text-xs ${p.stockQty === 0 ? 'text-red-400' : p.stockQty <= (p.reorderLevel || 5) ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {p.stockQty === 0 ? 'Out of stock' : `${p.stockQty} in stock`}
                      </div>
                    </div>
                  </button>
                )) : (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">No products found for "{debouncedSearch}"</div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Cart */}
        <div className="flex-1 glass rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-white/5 flex items-center gap-2">
            <ShoppingCart size={16} className="text-slate-500" />
            <span className="font-semibold text-white">Cart</span>
            <span className="badge bg-blue-500/20 text-blue-300 ml-auto">{cart.length} items</span>
            {totalItems > 0 && <span className="text-xs text-slate-500">{totalItems} units</span>}
            {cart.length > 0 && (
              <button onClick={() => setCart([])} className="text-xs text-red-400 hover:text-red-300 ml-1">Clear</button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            <AnimatePresence>
              {cart.map(item => (
                <motion.div key={item.product.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                  className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-slate-200 truncate">{item.product.name}</div>
                    <div className="text-xs text-slate-500">₹{Number(item.product.price).toLocaleString('en-IN')} each • GST {item.product.gstPercent || 0}%</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.product.id, item.quantity - 1)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center">
                      <Minus size={12} />
                    </button>
                    <input type="number" value={item.quantity}
                      onChange={e => updateQty(item.product.id, parseInt(e.target.value) || 1)}
                      className="w-12 text-center text-sm font-bold bg-white/5 border border-white/10 rounded-lg py-1 text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <button onClick={() => updateQty(item.product.id, item.quantity + 1)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center">
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className="w-24 text-right font-semibold text-sm text-white">
                    ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                  </div>
                  <button onClick={() => removeFromCart(item.product.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400">
                    <X size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {!cart.length && (
              <div className="flex flex-col items-center justify-center h-48">
                <ShoppingCart size={32} className="text-slate-600 mb-3" />
                <p className="text-sm text-slate-500">Search and add products to start billing</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Customer + Summary */}
      <div className="w-80 flex flex-col gap-4">
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <User size={14} className="text-slate-500" />
            <span className="text-sm font-semibold text-white">Customer</span>
            <span className="text-xs text-slate-500 ml-1">(optional)</span>
          </div>
          <div className="space-y-2">
            <input value={customer.name} onChange={e => setCustomer(p => ({ ...p, name: e.target.value }))} className="input text-sm" placeholder="Customer name" />
            <input value={customer.email} onChange={e => setCustomer(p => ({ ...p, email: e.target.value }))} className="input text-sm" placeholder="Email (for invoice)" type="email" />
            <input value={customer.phone} onChange={e => setCustomer(p => ({ ...p, phone: e.target.value }))} className="input text-sm" placeholder="Phone (10 digits)" maxLength={10} />
          </div>
        </div>

        <div className="glass rounded-2xl p-4 flex-1">
          <h3 className="font-semibold text-white mb-4">Bill Summary</h3>
          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-2">
              <Tag size={13} className="text-slate-500" />
              <span className="text-sm text-slate-400 flex-1">Discount (₹)</span>
              <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} min={0} max={subtotal}
                className="w-24 text-sm text-right bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-white focus:outline-none" />
            </div>
            <div className="flex items-center gap-2">
              <Percent size={13} className="text-slate-500" />
              <span className="text-sm text-slate-400 flex-1">Inter-state (IGST)</span>
              <input type="checkbox" checked={interState} onChange={e => setInterState(e.target.checked)} className="w-4 h-4 accent-blue-600" />
            </div>
          </div>
          {/* IMPROVEMENT: Note that tax is backend-calculated */}
          <div className="border border-blue-500/20 bg-blue-500/5 rounded-xl px-3 py-2 mb-4 text-xs text-blue-300">
            💡 Tax is calculated by the server based on each product's GST rate.
          </div>
          <div className="border-t border-white/10 pt-4 space-y-2">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            {discountAmt > 0 && (
              <div className="flex justify-between text-sm text-emerald-400">
                <span>Discount</span>
                <span>− ₹{discountAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-500">
              <span>GST (server-calculated)</span>
              <span>—</span>
            </div>
            <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-lg">
              <span className="text-white">Est. Total</span>
              <span className="text-blue-400">₹{(subtotal - discountAmt).toLocaleString('en-IN', { minimumFractionDigits: 2 })}+</span>
            </div>
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={handleCreateOrder} disabled={!cart.length || createOrder.isPending}
            className="btn-primary w-full justify-center mt-4 py-3 text-base disabled:opacity-50">
            {createOrder.isPending ? 'Creating...' : <><ArrowRight size={18} /> Generate Bill</>}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
