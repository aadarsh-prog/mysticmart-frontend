import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText } from 'lucide-react'
import { useInvoices } from '../hooks/useInvoices'
import { useNavigate } from 'react-router-dom'
import { format, isValid } from 'date-fns'
import { useDebounce } from '../hooks/useDebounce'
import PageHeader from '../components/ui/PageHeader'
import SearchInput from '../components/ui/SearchInput'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import EmptyState from '../components/ui/EmptyState'
import LoadingPage from '../components/ui/LoadingPage'

export default function InvoicesPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const debouncedSearch = useDebounce(search, 300)
  const { data, isLoading } = useInvoices({ search: debouncedSearch, page, size: 20 })

  // BUG FIX: Same date guard
  const fmtDate = (d) => { const dt = new Date(d); return isValid(dt) ? format(dt, 'dd MMM yy') : '—' }

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" subtitle={`${data?.totalElements || 0} invoices generated`} />
      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/5">
          <SearchInput value={search} onChange={s => { setSearch(s); setPage(0) }} placeholder="Search by invoice number or customer..." className="max-w-sm" />
        </div>
        {isLoading ? <div className="p-8"><LoadingPage /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 bg-white/3">
                  {['Invoice #', 'Customer', 'Items', 'Subtotal', 'Tax', 'Total', 'Payment', 'Status', 'Date', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.content?.map(inv => (
                  <motion.tr key={inv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="border-b border-white/5 hover:bg-white/3 cursor-pointer transition-colors"
                    onClick={() => navigate(`/invoices/${inv.id}`)}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blue-400">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-200">{inv.customerName || <span className="text-slate-500">Walk-in</span>}</td>
                    <td className="px-4 py-3 text-slate-500">{inv.items?.length ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-300">₹{Number(inv.subtotal || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-slate-500">₹{Number(inv.totalTax || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-bold text-white">₹{Number(inv.totalAmount || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      {inv.paymentMode
                        ? <span className="badge bg-white/10 text-slate-300">{inv.paymentMode}</span>
                        : <span className="text-slate-600">—</span>
                      }
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{fmtDate(inv.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button className="text-xs text-blue-400 hover:text-blue-300 font-medium whitespace-nowrap">View →</button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {!data?.content?.length && (
              <EmptyState icon={FileText} title="No invoices yet"
                message={debouncedSearch ? `No invoices matching "${debouncedSearch}"` : "Invoices are generated automatically after payment."} />
            )}
          </div>
        )}
        {data?.totalPages > 1 && (
          <div className="p-4 border-t border-white/5">
            <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} size={20} onChange={setPage} />
          </div>
        )}
      </div>
    </div>
  )
}
