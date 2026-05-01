import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, CheckCircle } from 'lucide-react'

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) {
  // IMPROVEMENT: Escape key cancels the dialog
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="relative glass-light rounded-2xl p-6 max-w-sm w-full z-10"
            onClick={e => e.stopPropagation()}
          >
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${danger ? 'bg-red-500/20' : 'bg-blue-500/20'}`}>
              {danger
                ? <AlertTriangle size={22} className="text-red-400" />
                : <CheckCircle size={22} className="text-blue-400" />
              }
            </div>
            <h3 className="text-base font-semibold text-white text-center mb-2">{title}</h3>
            {message && <p className="text-sm text-slate-400 text-center mb-6">{message}</p>}
            <div className="flex gap-3">
              <button onClick={onCancel} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button
                onClick={onConfirm}
                className={`flex-1 justify-center inline-flex items-center gap-2 px-4 py-2.5 text-white text-sm font-semibold rounded-xl transition-all active:scale-95 ${
                  danger ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-900/30' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
