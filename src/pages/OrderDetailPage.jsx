import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, CreditCard, CheckCircle, XCircle, RotateCcw, Printer, RefreshCw, Plus, Trash2 } from 'lucide-react'
import { useOrder, useCancelOrder } from '../hooks/useOrders'
import { useInitiatePayment, useVerifyPayment, useReportFailure, useRetryPayment, usePaymentByOrder } from '../hooks/usePayments'
import { useInvoiceByOrder } from '../hooks/useInvoices'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingPage from '../components/ui/LoadingPage'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useState, useRef } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const PAY_MODES = ['CASH', 'CARD', 'UPI', 'WALLET']
const PAY_MODE_ICONS = { CASH: '💵', CARD: '💳', UPI: '📱', WALLET: '👛' }

// ── Split payment row component ────────────────────────────────────────────
function SplitRow({ split, index, total, usedAmount, onChange, onRemove, isLast }) {
  const remaining = total - usedAmount + Number(split.amount || 0)
  return (
    <div className="flex items-center gap-2 p-3 glass rounded-xl">
      <select
        value={split.mode}
        onChange={e => onChange(index, 'mode', e.target.value)}
        className="input text-sm w-32 py-2"
      >
        {PAY_MODES.map(m => <option key={m} value={m}>{PAY_MODE_ICONS[m]} {m}</option>)}
      </select>
      <div className="flex-1">
        <input
          type="number"
          value={split.amount}
          onChange={e => onChange(index, 'amount', e.target.value)}
          placeholder="Amount"
          className="input text-sm py-2"
          step="0.01"
          min="0.01"
          max={remaining}
        />
      </div>
      {split.mode === 'CASH' && (
        <div className="flex-1">
          <input
            type="number"
            value={split.cashReceived}
            onChange={e => onChange(index, 'cashReceived', e.target.value)}
            placeholder="Cash received"
            className="input text-sm py-2"
            step="0.01"
            min={split.amount}
          />
        </div>
      )}
      {!isLast && (
        <button onClick={() => onRemove(index)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
          <Trash2 size={14} />
        </button>
      )}
    </div>
  )
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: order, isLoading, refetch } = useOrder(id)
  const { data: payment } = usePaymentByOrder(id)
  const { data: invoice } = useInvoiceByOrder(id)
  const initiate = useInitiatePayment()
  const verify = useVerifyPayment()
  const reportFail = useReportFailure()
  const retry = useRetryPayment()
  const cancelOrder = useCancelOrder()

  const [payModal, setPayModal] = useState(false)
  const [payMode, setPayMode] = useState('CASH')           // single mode
  const [isSplit, setIsSplit] = useState(false)             // FIX: toggle between single and split
  const [cashReceived, setCashReceived] = useState('')
  const [cancelConfirm, setCancelConfirm] = useState(false)
  const idempKeyRef = useRef(`idem_${Date.now()}_${Math.random().toString(36).slice(2)}`)

  // FIX: Split payment state — list of { mode, amount, cashReceived }
  const [splits, setSplits] = useState([
    { mode: 'CASH', amount: '', cashReceived: '' },
    { mode: 'UPI',  amount: '', cashReceived: '' },
  ])

  const openPayModal = () => {
    idempKeyRef.current = `idem_${Date.now()}_${Math.random().toString(36).slice(2)}`
    setCashReceived('')
    setPayMode('CASH')
    setIsSplit(false)
    setSplits([
      { mode: 'CASH', amount: '', cashReceived: '' },
      { mode: 'UPI',  amount: '', cashReceived: '' },
    ])
    setPayModal(true)
  }

  if (isLoading) return <LoadingPage />
  if (!order) return <div className="text-center py-16 text-slate-500">Order not found</div>

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const cashReceivedNum = Number(cashReceived) || 0
  const change = payMode === 'CASH' && !isSplit ? Math.max(0, cashReceivedNum - order.totalPayable) : 0
  const canPay = ['DRAFT', 'CONFIRMED', 'FAILED'].includes(order.status)

  // ── Split validation ──────────────────────────────────────────────────────
  const splitsTotal = splits.reduce((s, r) => s + Number(r.amount || 0), 0)
  const splitsBalanced = Math.abs(splitsTotal - order.totalPayable) < 0.01

  const updateSplit = (index, field, value) => {
    setSplits(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s))
  }
  const addSplitRow = () => {
    if (splits.length >= 4) { toast.error('Maximum 4 split components'); return }
    setSplits(prev => [...prev, { mode: 'CARD', amount: '', cashReceived: '' }])
  }
  const removeSplitRow = (index) => {
    if (splits.length <= 2) return
    setSplits(prev => prev.filter((_, i) => i !== index))
  }

  // Auto-fill last split amount to balance remaining
  const handleAutoBalance = () => {
    const subtotalExceptLast = splits.slice(0, -1).reduce((s, r) => s + Number(r.amount || 0), 0)
    const remaining = order.totalPayable - subtotalExceptLast
    if (remaining > 0) {
      setSplits(prev => prev.map((s, i) => i === prev.length - 1 ? { ...s, amount: remaining.toFixed(2) } : s))
    }
  }

  // ── Razorpay loader ───────────────────────────────────────────────────────
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) { resolve(true); return }
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })

  const openRazorpay = async (paymentData) => {
    const loaded = await loadRazorpayScript()
    if (!loaded) { toast.error('Failed to load Razorpay. Check your internet connection.'); return }
    const rzpKey = paymentData.razorpayKeyId || paymentData.keyId || paymentData.key
      || import.meta.env.VITE_RAZORPAY_KEY_ID || ''
    if (!rzpKey) { toast.error('Payment gateway key not configured.'); return }
    const rzp = new window.Razorpay({
      key: rzpKey,
      amount: Math.round(order.totalPayable * 100),
      currency: 'INR',
      name: 'MysticMart',
      description: `Order #${id}`,
      order_id: paymentData.gatewayOrderId,
      prefill: { name: order.customerName || '', email: order.customerEmail || '', contact: order.customerPhone || '' },
      theme: { color: '#2563eb' },
      handler: async (response) => {
        try {
          await verify.mutateAsync({
            paymentId: paymentData.id,
            gatewayOrderId: response.razorpay_order_id,
            gatewayPaymentId: response.razorpay_payment_id,
            gatewaySignature: response.razorpay_signature,
          })
          refetch()
          toast.success('Payment successful! Invoice generated.')
        } catch {}
      },
      modal: {
        ondismiss: async () => {
          try {
            await reportFail.mutateAsync({ paymentId: paymentData.id, reason: 'User dismissed payment' })
            refetch()
            toast.error('Payment cancelled.')
          } catch {}
        }
      }
    })
    rzp.open()
  }

  // ── Handle pay button ─────────────────────────────────────────────────────
  const handlePay = async () => {
    try {
      if (isSplit) {
        // SPLIT PAYMENT
        if (!splitsBalanced) {
          toast.error(`Split amounts (₹${splitsTotal.toFixed(2)}) must equal order total (${fmt(order.totalPayable)})`)
          return
        }
        // Validate CASH components have cashReceived
        for (const s of splits) {
          if (s.mode === 'CASH' && Number(s.cashReceived || 0) < Number(s.amount)) {
            toast.error('Cash received must be ≥ split cash amount')
            return
          }
        }
        const body = {
          orderId: Number(id),
          mode: 'SPLIT',
          idempotencyKey: idempKeyRef.current,
          splits: splits.map(s => ({
            mode: s.mode,
            amount: Number(s.amount),
            ...(s.mode === 'CASH' ? { cashReceived: Number(s.cashReceived) } : {})
          }))
        }
        const paymentData = await initiate.mutateAsync(body)
        setPayModal(false)
        refetch()
        toast.success('Split payment initiated! Complete any digital payments.')
        return
      }

      // SINGLE MODE PAYMENT
      const body = { orderId: Number(id), mode: payMode, idempotencyKey: idempKeyRef.current }
      if (payMode === 'CASH') {
        if (cashReceivedNum <= 0) { toast.error('Enter cash received amount'); return }
        if (cashReceivedNum < order.totalPayable) { toast.error(`Cash must be ≥ ${fmt(order.totalPayable)}`); return }
        body.cashReceived = cashReceivedNum
      }
      const paymentData = await initiate.mutateAsync(body)
      setPayModal(false)

      if (payMode === 'CASH') {
        refetch()
        toast.success(`Cash payment done! Change: ${fmt(change)}`)
      } else {
        await openRazorpay(paymentData)
      }
    } catch {}
  }

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center gap-4 flex-wrap">
        <button onClick={() => navigate(-1)} className="btn-secondary px-3"><ArrowLeft size={16} /></button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-white">Order #{id}</h1>
          {order.createdAt && <p className="text-xs text-slate-500">{format(new Date(order.createdAt), 'dd MMM yyyy, hh:mm a')}</p>}
        </div>
        <StatusBadge status={order.status} />
        <button onClick={() => refetch()} className="btn-secondary px-2 py-2" title="Refresh">
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Order Items */}
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">Order Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs font-medium text-slate-500 border-b border-white/5">
                    <th className="pb-2 text-left">Product</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Price</th>
                    <th className="pb-2 text-right">GST</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items?.map(item => (
                    <tr key={item.id} className="border-b border-white/5 last:border-0">
                      <td className="py-2.5">
                        <div className="font-medium text-slate-200">{item.productName}</div>
                        <div className="text-xs text-slate-500">{item.productSku}</div>
                      </td>
                      <td className="py-2.5 text-right text-slate-300">{item.quantity}</td>
                      <td className="py-2.5 text-right text-slate-300">{fmt(item.unitPrice)}</td>
                      <td className="py-2.5 text-right text-slate-500">{item.gstPercent}%</td>
                      <td className="py-2.5 text-right font-semibold text-white">{fmt(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Details */}
          {payment && (
            <div className="glass rounded-2xl p-5">
              <h2 className="font-semibold text-white mb-3">Payment Details</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Mode', <span key="m" className="badge bg-white/10 text-slate-300">{PAY_MODE_ICONS[payment.mode]} {payment.mode}</span>],
                  ['Status', <StatusBadge key="s" status={payment.status} />],
                  ['Amount', fmt(payment.amount)],
                  ...(payment.cashReceived ? [['Cash Received', fmt(payment.cashReceived)], ['Change Returned', fmt(payment.changeReturned)]] : []),
                  ...(payment.gatewayPaymentId ? [['Gateway ID', <span key="g" className="font-mono text-xs truncate">{payment.gatewayPaymentId}</span>]] : []),
                ].map(([k, v]) => (
                  <div key={k}>
                    <div className="text-slate-500 text-xs mb-0.5">{k}</div>
                    <div className="font-medium text-slate-200">{v}</div>
                  </div>
                ))}
              </div>
              {/* FIX: Show split breakdown if present */}
              {payment.mode === 'SPLIT' && payment.splits?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/5">
                  <div className="text-xs text-slate-500 mb-2">Split Breakdown</div>
                  <div className="space-y-1">
                    {payment.splits.map((s, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-slate-400">{PAY_MODE_ICONS[s.mode]} {s.mode}</span>
                        <span className="text-slate-200">{fmt(s.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Invoice */}
          {invoice && (
            <div className="glass rounded-2xl p-5 border border-emerald-500/30 bg-emerald-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle size={18} className="text-emerald-400" />
                  <h2 className="font-semibold text-emerald-300">Invoice Generated</h2>
                </div>
                <button onClick={() => navigate(`/invoices/${invoice.id}`)} className="btn-primary text-sm py-1.5">View Invoice →</button>
              </div>
              <p className="text-sm text-emerald-400/70 mt-1">Invoice #{invoice.invoiceNumber} • {fmt(invoice.totalAmount)}</p>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">Bill Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span className="text-slate-200">{fmt(order.subtotal)}</span></div>
              {order.totalTax > 0 && <div className="flex justify-between"><span className="text-slate-400">GST</span><span className="text-slate-200">{fmt(order.totalTax)}</span></div>}
              {order.discountAmount > 0 && <div className="flex justify-between text-emerald-400"><span>Discount</span><span>− {fmt(order.discountAmount)}</span></div>}
              <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-base">
                <span className="text-white">Total</span>
                <span className="text-blue-400">{fmt(order.totalPayable)}</span>
              </div>
            </div>
          </div>

          {(order.customerName || order.customerEmail) && (
            <div className="glass rounded-2xl p-5">
              <h2 className="font-semibold text-white mb-3">Customer</h2>
              <div className="text-sm space-y-1">
                {order.customerName && <div className="font-medium text-slate-200">{order.customerName}</div>}
                {order.customerEmail && <div className="text-slate-400">{order.customerEmail}</div>}
                {order.customerPhone && <div className="text-slate-400">{order.customerPhone}</div>}
              </div>
            </div>
          )}

          <div className="glass rounded-2xl p-4 space-y-2">
            {canPay && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={openPayModal} className="btn-primary w-full justify-center py-3">
                <CreditCard size={18} /> Pay Now
              </motion.button>
            )}
            {order.status === 'FAILED' && (
              <button onClick={() => retry.mutateAsync(id).then(refetch)} disabled={retry.isPending}
                className="btn-secondary w-full justify-center">
                <RotateCcw size={16} /> {retry.isPending ? 'Retrying...' : 'Retry Payment'}
              </button>
            )}
            {order.status === 'PAID' && (
              <button onClick={() => window.print()} className="btn-secondary w-full justify-center">
                <Printer size={16} /> Print Receipt
              </button>
            )}
            {['DRAFT', 'FAILED'].includes(order.status) && (
              <button onClick={() => setCancelConfirm(true)}
                className="w-full flex items-center justify-center gap-2 text-sm text-red-400 hover:text-red-300 py-2 hover:bg-red-500/10 rounded-xl transition-colors">
                <XCircle size={16} /> Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Payment Modal ──────────────────────────────────────────────────── */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Payment" size="md">
        <div className="space-y-4">

          {/* Toggle: Single vs Split */}
          <div className="flex items-center gap-2 p-1 glass rounded-xl">
            <button
              onClick={() => setIsSplit(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${!isSplit ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Single Payment
            </button>
            <button
              onClick={() => setIsSplit(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${isSplit ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              🔀 Split Payment
            </button>
          </div>

          {/* ── SINGLE PAYMENT ────────────────────────────────────────────── */}
          {!isSplit && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {PAY_MODES.map(m => (
                  <button key={m} onClick={() => setPayMode(m)}
                    className={`py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      payMode === m ? 'border-blue-500 bg-blue-500/20 text-blue-300' : 'border-white/10 hover:border-white/20 text-slate-400'
                    }`}>
                    {PAY_MODE_ICONS[m]} {m}
                  </button>
                ))}
              </div>

              {payMode === 'CASH' && (
                <div>
                  <label className="label">Cash Received (₹)</label>
                  <input type="number" value={cashReceived}
                    onChange={e => setCashReceived(e.target.value)}
                    className="input text-lg font-bold text-center"
                    placeholder="0.00" min={0} step="0.01" autoFocus />
                  {cashReceivedNum > 0 && cashReceivedNum >= order.totalPayable && (
                    <div className="mt-2 text-center text-emerald-400 font-semibold text-sm">
                      Change: {fmt(cashReceivedNum - order.totalPayable)}
                    </div>
                  )}
                  {cashReceivedNum > 0 && cashReceivedNum < order.totalPayable && (
                    <div className="mt-2 text-center text-red-400 text-sm">
                      Short by {fmt(order.totalPayable - cashReceivedNum)}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── SPLIT PAYMENT ─────────────────────────────────────────────── */}
          {isSplit && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400 bg-blue-500/10 border border-blue-500/20 rounded-xl px-3 py-2">
                💡 Enter how much the customer pays by each method. Total must equal the order amount.
              </div>

              {splits.map((split, i) => {
                const usedBefore = splits.slice(0, i).reduce((s, r) => s + Number(r.amount || 0), 0)
                return (
                  <SplitRow
                    key={i}
                    split={split}
                    index={i}
                    total={order.totalPayable}
                    usedAmount={usedBefore}
                    onChange={updateSplit}
                    onRemove={removeSplitRow}
                    isLast={i === splits.length - 1}
                  />
                )
              })}

              <div className="flex gap-2">
                {splits.length < 4 && (
                  <button onClick={addSplitRow} className="btn-secondary flex-1 justify-center text-sm py-2">
                    <Plus size={14} /> Add Method
                  </button>
                )}
                <button onClick={handleAutoBalance} className="btn-secondary flex-1 justify-center text-sm py-2">
                  Auto-balance last
                </button>
              </div>

              {/* Running total */}
              <div className={`flex justify-between text-sm font-semibold p-3 rounded-xl ${
                splitsBalanced ? 'bg-emerald-500/10 text-emerald-400' :
                splitsTotal > order.totalPayable ? 'bg-red-500/10 text-red-400' :
                'bg-white/5 text-slate-400'
              }`}>
                <span>Split total</span>
                <span>₹{splitsTotal.toFixed(2)} / {fmt(order.totalPayable)}</span>
              </div>
              {!splitsBalanced && (
                <div className="text-xs text-red-400 text-center">
                  {splitsTotal > order.totalPayable
                    ? `Over by ₹${(splitsTotal - order.totalPayable).toFixed(2)}`
                    : `Remaining: ₹${(order.totalPayable - splitsTotal).toFixed(2)}`}
                </div>
              )}
            </div>
          )}

          {/* Order total summary */}
          <div className="glass rounded-xl p-3 flex justify-between font-bold">
            <span className="text-slate-300">Order Total</span>
            <span className="text-blue-400">{fmt(order.totalPayable)}</span>
          </div>

          <button
            onClick={handlePay}
            disabled={initiate.isPending
              || (!isSplit && payMode === 'CASH' && cashReceivedNum < order.totalPayable)
              || (isSplit && !splitsBalanced)
            }
            className="btn-primary w-full justify-center py-3 disabled:opacity-50"
          >
            {initiate.isPending ? 'Processing...' : isSplit ? 'Confirm Split Payment' : `Confirm ${payMode} Payment`}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={cancelConfirm}
        title="Cancel Order"
        message="Cancel this order? This cannot be undone."
        confirmLabel="Cancel Order"
        onConfirm={async () => { await cancelOrder.mutateAsync(id); refetch(); setCancelConfirm(false) }}
        onCancel={() => setCancelConfirm(false)}
      />
    </div>
  )
}
