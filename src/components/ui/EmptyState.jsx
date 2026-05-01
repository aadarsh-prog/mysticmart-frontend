export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 border border-white/5">
        {Icon && <Icon size={28} className="text-slate-500" />}
      </div>
      <h3 className="text-base font-semibold text-slate-200 mb-1">{title}</h3>
      {message && <p className="text-sm text-slate-500 max-w-xs mb-4">{message}</p>}
      {action}
    </div>
  )
}
