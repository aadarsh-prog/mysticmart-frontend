import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Package, Edit, Trash2, ArrowUpDown, AlertTriangle, Download, QrCode, X, CheckCircle } from 'lucide-react'
import { useProducts, useLowStockProducts, useCreateProduct, useUpdateProduct, useAdjustStock, useDeleteProduct } from '../hooks/useProducts'
import { useAuth } from '../context/AuthContext'
import { useForm } from 'react-hook-form'
import { useDebounce } from '../hooks/useDebounce'
import PageHeader from '../components/ui/PageHeader'
import SearchInput from '../components/ui/SearchInput'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import LoadingPage from '../components/ui/LoadingPage'
import FormField from '../components/ui/FormField'
import toast from 'react-hot-toast'

// ── Barcode Preview Modal ──────────────────────────────────────────────────
// Uses fetch() + Blob URL so the request goes through Vite's proxy AND carries
// the JWT Authorization header. Native <img src="/api/..."> bypasses the proxy.

function BarcodeModal({ product, onClose }) {
  const [imgSrc, setImgSrc] = useState(null)      // blob: URL for <img>
  const [blobRef, setBlobRef] = useState(null)     // blob reference for download
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    if (!product?.id) return

    let active = true
    let objectUrl = null

    setImgSrc(null)
    setBlobRef(null)
    setErrorMsg(null)
    setLoading(true)

    const token = localStorage.getItem('mm_access_token')
    fetch(`/api/products/${product.id}/barcode`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status} — ${res.statusText}`)
        return res.blob()
      })
      .then(blob => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setImgSrc(objectUrl)
        setBlobRef(blob)       // keep the blob for download, don't rely on objectUrl
      })
      .catch(e => {
        if (active) setErrorMsg(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      // Revoke immediately on cleanup — we re-create from blob on download
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [product?.id])

  const handleDownload = () => {
    if (!blobRef) return
    // Create a fresh object URL from the stored blob for the download
    const url = URL.createObjectURL(blobRef)
    const a = document.createElement('a')
    a.href = url
    a.download = `barcode-product-${product.id}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    // Revoke after a short delay so browser finishes the download
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (!product) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative glass rounded-2xl p-8 max-w-sm w-full z-10 text-center"
        >
          <button onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
            <X size={18} />
          </button>

          {/* Success badge */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle size={20} className="text-emerald-400" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold text-white">Product Created!</div>
              <div className="text-xs text-slate-400 truncate max-w-[180px]">{product.name}</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mb-4">
            <QrCode size={16} className="text-blue-400" />
            <span className="text-sm font-medium text-slate-300">Barcode Label</span>
          </div>

          {/* Barcode image area */}
          <div className="bg-white rounded-xl p-4 mb-4 w-full min-h-[100px] flex flex-col items-center justify-center">
            {loading && (
              <div className="flex flex-col items-center gap-2 py-2">
                <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-gray-400">Generating barcode...</span>
              </div>
            )}
            {!loading && imgSrc && (
              <img src={imgSrc} alt={`Barcode for ${product.name}`} className="w-full h-20 object-contain" />
            )}
            {!loading && !imgSrc && errorMsg && (
              <div className="flex flex-col items-center gap-1 py-2">
                <QrCode size={28} className="text-gray-300" />
                <span className="text-xs text-red-400 font-medium">Failed to load barcode</span>
                <span className="text-xs text-gray-400 max-w-[200px] text-center">{errorMsg}</span>
              </div>
            )}
            <div className="text-xs text-gray-400 mt-2 font-mono">
              ID: {product.id} · SKU: {product.sku}
            </div>
          </div>

          <p className="text-xs text-slate-500 mb-5">
            Print this label and stick it on the product.
            The barcode gun reads Product ID {product.id} at the billing counter.
          </p>

          <button
            onClick={handleDownload}
            disabled={!blobRef || loading}
            className="btn-primary w-full justify-center disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={16} />
            {loading ? 'Generating...' : !blobRef ? 'Barcode unavailable' : 'Download Barcode PNG'}
          </button>

          <button onClick={onClose} className="btn-secondary w-full justify-center mt-2">
            Close
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}


export default function InventoryPage() {
  const { hasRole } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [adjusting, setAdjusting] = useState(null)
  const [deleting, setDeleting] = useState(null)
  // State that holds the newly-created product so the barcode modal can show it
  const [barcodeProduct, setBarcodeProduct] = useState(null)

  const debouncedSearch = useDebounce(search, 300)
  const { data, isLoading } = useProducts({ search: debouncedSearch, page, size: 20 })
  const { data: lowStock } = useLowStockProducts()
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct()
  const adjustStock = useAdjustStock()
  const deleteProduct = useDeleteProduct()

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm()
  const { register: regAdj, handleSubmit: submitAdj, reset: resetAdj, watch: watchAdj } = useForm({ defaultValues: { quantity: 0, reason: 'New Delivery' } })

  const openEdit = (p) => {
    setEditing(p)
    setShowAdd(true)
    setValue('name', p.name)
    setValue('description', p.description || '')
    setValue('price', p.price)
    setValue('reorderLevel', p.reorderLevel)
    setValue('category', p.category || '')
    setValue('unit', p.unit || '')
    setValue('gstPercent', p.gstPercent ?? 18)
  }

  const closeProductModal = () => {
    setShowAdd(false)
    setEditing(null)
    reset()
  }

  const onSubmit = async (data) => {
    try {
      if (editing) {
        await updateProduct.mutateAsync({ id: editing.id, ...data })
        closeProductModal()
      } else {
        // FIX: After creating a product, show the barcode modal immediately.
        // The API response includes barcodeUrl = "/api/products/{id}/barcode".
        const created = await createProduct.mutateAsync(data)
        closeProductModal()
        setBarcodeProduct(created)  // ← triggers BarcodeModal
      }
    } catch {}
  }

  // Download barcode for any existing product
  // FIX: Use fetch() + Blob URL so the request goes through Vite proxy
  // with the JWT auth header — avoids "File wasn't available on site" error.
  const downloadBarcode = async (p) => {
    try {
      const token = localStorage.getItem('mm_access_token')
      const apiUrl = p.barcodeUrl || `/api/products/${p.id}/barcode`
      const res = await fetch(apiUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `barcode-product-${p.id}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    } catch (e) {
      console.error('Barcode download failed:', e)
      // import toast is already in scope
      toast.error('Barcode download failed. Is the backend running?')
    }
  }

  const onAdjust = async (data) => {
    try {
      await adjustStock.mutateAsync({ id: adjusting.id, quantity: Number(data.quantity), reason: data.reason })
      setAdjusting(null)
      resetAdj()
    } catch {}
  }

  const adjQty = watchAdj('quantity', 0)
  const newQty = adjusting ? adjusting.stockQty + Number(adjQty) : 0

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory"
        subtitle={`${data?.totalElements || 0} products • ${lowStock?.length || 0} low stock`}
        action={hasRole('MANAGER') && (
          <button onClick={() => { setEditing(null); reset(); setShowAdd(true) }} className="btn-primary">
            <Plus size={16} /> Add Product
          </button>
        )}
      />

      <AnimatePresence>
        {lowStock?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-center gap-3">
            <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
            <span className="text-sm text-amber-300 font-medium">
              {lowStock.length} product{lowStock.length > 1 ? 's are' : ' is'} below reorder level — restocking needed.
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/5">
          <SearchInput value={search} onChange={s => { setSearch(s); setPage(0) }} placeholder="Search by name, SKU, or category..." className="max-w-sm" />
        </div>
        {isLoading ? <div className="p-8"><LoadingPage /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 text-xs font-medium bg-white/3">
                  {['Product', 'SKU', 'Category', 'Price', 'Stock Level', 'GST', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data?.content?.map(p => {
                  const stockPct = p.reorderLevel > 0 ? Math.min(100, (p.stockQty / (p.reorderLevel * 3)) * 100) : 100
                  return (
                    <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-200">{p.name}</div>
                        {p.description && <div className="text-xs text-slate-500 truncate max-w-[180px]">{p.description}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="px-4 py-3">
                        {p.category
                          ? <span className="badge bg-blue-500/20 text-blue-300">{p.category}</span>
                          : <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">₹{Number(p.price).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className={`font-bold text-sm ${p.stockQty === 0 ? 'text-red-400' : p.lowStock ? 'text-amber-400' : 'text-slate-200'}`}>
                            {p.stockQty}
                            {p.unit ? <span className="font-normal text-xs text-slate-500 ml-1">{p.unit}</span> : null}
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            <div className="w-16 h-1 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${p.stockQty === 0 ? 'bg-red-500' : p.lowStock ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                style={{ width: `${stockPct}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-600">min {p.reorderLevel}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{p.gstPercent}%</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {/* FIX: Barcode download button for every existing product */}
                          <button
                            onClick={() => downloadBarcode(p)}
                            className="p-1.5 rounded-lg hover:bg-purple-500/20 text-slate-500 hover:text-purple-400 transition-colors"
                            title="Download barcode label"
                          >
                            <QrCode size={14} />
                          </button>
                          {hasRole('MANAGER') && (
                            <>
                              <button onClick={() => { resetAdj(); setAdjusting(p) }}
                                className="p-1.5 rounded-lg hover:bg-blue-500/20 text-slate-500 hover:text-blue-400 transition-colors"
                                title="Adjust stock">
                                <ArrowUpDown size={14} />
                              </button>
                              <button onClick={() => openEdit(p)}
                                className="p-1.5 rounded-lg hover:bg-blue-500/20 text-slate-500 hover:text-blue-400 transition-colors"
                                title="Edit product">
                                <Edit size={14} />
                              </button>
                            </>
                          )}
                          {hasRole('ADMIN') && (
                            <button onClick={() => setDeleting(p)}
                              className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors"
                              title="Delete product">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
            {!data?.content?.length && (
              <EmptyState icon={Package} title="No products found" message={debouncedSearch ? `No results for "${debouncedSearch}"` : "Add your first product to get started."} />
            )}
          </div>
        )}
        {data?.totalPages > 1 && (
          <div className="p-4 border-t border-white/5">
            <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} size={20} onChange={setPage} />
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <Modal open={showAdd} onClose={closeProductModal} title={editing ? `Edit: ${editing.name}` : 'Add Product'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <FormField label="Name" required error={errors.name?.message} className="col-span-2">
            <input {...register('name', { required: 'Required' })} className="input" placeholder="Product name" />
          </FormField>
          {!editing && (
            <FormField label="SKU" required error={errors.sku?.message}>
              <input {...register('sku', { required: 'Required' })} className="input" placeholder="PROD-001" />
            </FormField>
          )}
          <FormField label="Category">
            <input {...register('category')} className="input" placeholder="Electronics" />
          </FormField>
          <FormField label="Price (₹)" required error={errors.price?.message}>
            <input {...register('price', { required: 'Required', min: { value: 0.01, message: 'Must be > 0' }, valueAsNumber: true })} type="number" step="0.01" className="input" />
          </FormField>
          <FormField label="GST %">
            <select {...register('gstPercent', { valueAsNumber: true })} className="input">
              {[0, 5, 12, 18, 28].map(g => <option key={g} value={g}>{g}%</option>)}
            </select>
          </FormField>
          {!editing && (
            <FormField label="Opening Stock" required error={errors.stockQty?.message}>
              <input {...register('stockQty', { required: 'Required', min: 0, valueAsNumber: true })} type="number" className="input" defaultValue={0} />
            </FormField>
          )}
          <FormField label="Reorder Level">
            <input {...register('reorderLevel', { valueAsNumber: true })} type="number" className="input" defaultValue={10} />
          </FormField>
          <FormField label="Unit">
            <input {...register('unit')} className="input" placeholder="piece / kg / litre" />
          </FormField>
          <FormField label="Description" className="col-span-2">
            <textarea {...register('description')} className="input resize-none" rows={2} placeholder="Optional description" />
          </FormField>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeProductModal} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="btn-primary">
              {createProduct.isPending || updateProduct.isPending ? 'Saving...' : (editing ? 'Update Product' : 'Create & Get Barcode')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal open={!!adjusting} onClose={() => setAdjusting(null)} title="Adjust Stock" size="sm">
        {adjusting && (
          <form onSubmit={submitAdj(onAdjust)} className="space-y-4">
            <div className="glass rounded-xl p-4 text-center">
              <div className="text-sm text-slate-400 mb-1 truncate">{adjusting.name}</div>
              <div className="text-3xl font-bold text-white">{adjusting.stockQty}</div>
              <div className="text-xs text-slate-500">current stock {adjusting.unit ? `(${adjusting.unit})` : ''}</div>
            </div>
            <FormField label="Quantity (+ to add, − to deduct)">
              <input {...regAdj('quantity')} type="number" className="input text-center text-lg font-bold" autoFocus />
            </FormField>
            <div className={`text-center text-sm font-semibold py-2 rounded-xl ${
              newQty < 0 ? 'text-red-400 bg-red-500/10' :
              newQty <= adjusting.reorderLevel ? 'text-amber-400 bg-amber-500/10' :
              'text-emerald-400 bg-emerald-500/10'
            }`}>
              New stock: {newQty} units
              {newQty < 0 && ' ⚠ Cannot go below zero'}
            </div>
            <FormField label="Reason">
              <select {...regAdj('reason')} className="input">
                {['New Delivery', 'Manual Adjustment', 'Damaged/Expired', 'Stock Count Correction', 'Other'].map(r => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </FormField>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setAdjusting(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="submit" disabled={adjustStock.isPending || newQty < 0} className="btn-primary flex-1 justify-center">
                {adjustStock.isPending ? 'Saving...' : 'Update Stock'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Barcode Modal — shown automatically after product creation */}
      <BarcodeModal product={barcodeProduct} onClose={() => setBarcodeProduct(null)} />

      <ConfirmDialog
        open={!!deleting}
        title="Delete Product"
        message={`Delete "${deleting?.name}"? This cannot be undone and may affect existing orders.`}
        confirmLabel="Delete"
        onConfirm={async () => { await deleteProduct.mutateAsync(deleting.id); setDeleting(null) }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}