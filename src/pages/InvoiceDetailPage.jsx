import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Mail, Printer, CheckCircle } from 'lucide-react'
import { useInvoice, useResendInvoiceEmail } from '../hooks/useInvoices'
import { format, isValid } from 'date-fns'
import LoadingPage from '../components/ui/LoadingPage'

export default function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: invoice, isLoading } = useInvoice(id)
  const resend = useResendInvoiceEmail()

  if (isLoading) return <LoadingPage />
  if (!invoice) return <div className="text-center py-16 text-slate-500">Invoice not found</div>

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  // BUG FIX: date guard
  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'dd MMMM yyyy') : '—' }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6 print:hidden flex-wrap">
        <button onClick={() => navigate(-1)} className="btn-secondary px-3"><ArrowLeft size={16} /></button>
        <h1 className="text-xl font-bold text-white flex-1">Invoice {invoice.invoiceNumber}</h1>
        <div className="flex gap-2">
          {invoice.customerEmail && (
            <button onClick={() => resend.mutate(id)} disabled={resend.isPending} className="btn-secondary">
              <Mail size={15} /> {resend.isPending ? 'Sending...' : 'Resend Email'}
            </button>
          )}
          <button onClick={() => window.print()} className="btn-primary">
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl p-8 print:shadow-none print:border-none">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="text-xl font-bold text-white">MysticMart</span>
            </div>
            <div className="text-sm text-slate-500">Store Management System</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500 mb-1 uppercase tracking-wider">Tax Invoice</div>
            <div className="text-2xl font-bold text-blue-400">{invoice.invoiceNumber}</div>
            <div className="text-sm text-slate-500 mt-1">{fmtDate(invoice.createdAt)}</div>
          </div>
        </div>

        {/* Bill To */}
        {(invoice.customerName || invoice.customerEmail) && (
          <div className="bg-white/5 rounded-xl p-4 mb-6">
            <div className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wider">Bill To</div>
            <div className="font-semibold text-white">{invoice.customerName || 'Walk-in Customer'}</div>
            {invoice.customerEmail && <div className="text-sm text-slate-400 mt-0.5">{invoice.customerEmail}</div>}
            {invoice.customerPhone && <div className="text-sm text-slate-400">{invoice.customerPhone}</div>}
          </div>
        )}

        {/* Items Table */}
        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b-2 border-white/10 text-slate-500 text-xs font-medium">
              <th className="text-left pb-3">#</th>
              <th className="text-left pb-3">Product</th>
              <th className="text-right pb-3">Qty</th>
              <th className="text-right pb-3">Unit Price</th>
              <th className="text-right pb-3">GST %</th>
              <th className="text-right pb-3">Tax</th>
              <th className="text-right pb-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item, i) => (
              <tr key={item.id} className="border-b border-white/5 last:border-0">
                <td className="py-3 text-slate-500">{i + 1}</td>
                <td className="py-3">
                  <div className="font-medium text-slate-200">{item.productName}</div>
                  <div className="text-xs text-slate-500">{item.productSku}</div>
                </td>
                <td className="py-3 text-right text-slate-300">{item.quantity}</td>
                <td className="py-3 text-right text-slate-300">{fmt(item.unitPrice)}</td>
                <td className="py-3 text-right text-slate-400">{item.gstPercent}%</td>
                <td className="py-3 text-right text-slate-400">{fmt(item.lineTax)}</td>
                <td className="py-3 text-right font-semibold text-white">{fmt(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mb-6">
          <div className="w-64 space-y-2 text-sm">
            {[
              ['Subtotal', fmt(invoice.subtotal)],
              invoice.discountAmount > 0 && ['Discount', `− ${fmt(invoice.discountAmount)}`],
              invoice.cgst > 0 && ['CGST', fmt(invoice.cgst)],
              invoice.sgst > 0 && ['SGST', fmt(invoice.sgst)],
              invoice.igst > 0 && ['IGST', fmt(invoice.igst)],
            ].filter(Boolean).map(([k, v]) => (
              <div key={k} className="flex justify-between text-slate-400">
                <span>{k}</span><span>{v}</span>
              </div>
            ))}
            <div className="border-t-2 border-white/10 pt-2 flex justify-between font-bold text-base">
              <span className="text-white">Grand Total</span>
              <span className="text-blue-400">{fmt(invoice.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Payment Status */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle size={18} className="text-emerald-400 flex-shrink-0" />
          <div className="text-sm">
            <span className="font-semibold text-emerald-300">Payment received via {invoice.paymentMode}</span>
            <span className="text-emerald-400/70 ml-2">• {fmt(invoice.totalAmount)}</span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 mt-8">
          Thank you for shopping at MysticMart! This is a computer-generated invoice.
        </div>
      </div>
    </div>
  )
}
