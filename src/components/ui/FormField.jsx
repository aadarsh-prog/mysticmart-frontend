export default function FormField({ label, error, required, children, className = '', hint }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="text-red-400 ml-0.5" aria-hidden="true">*</span>}
          {hint && <span className="text-slate-500 font-normal ml-1.5 text-xs">({hint})</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs text-red-400 mt-1" role="alert">{error}</p>}
    </div>
  )
}
