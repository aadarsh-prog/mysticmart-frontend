import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, totalElements, size, onChange }) {
  // BUG FIX: When totalElements is 0 (empty filtered result), from = 1 which is wrong.
  // Should show "0 results" in that case.
  const from = totalElements === 0 ? 0 : page * size + 1
  const to = Math.min((page + 1) * size, totalElements)

  return (
    <div className="flex items-center justify-between text-sm text-slate-500">
      <span>
        {totalElements === 0
          ? 'No results'
          : `Showing ${from}–${to} of ${totalElements}`
        }
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 0}
          className="p-2 rounded-lg hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {/* IMPROVEMENT: Show up to 5 page number buttons instead of just current/total */}
        <PageNumbers page={page} totalPages={totalPages} onChange={onChange} />
        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages - 1}
          className="p-2 rounded-lg hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

function PageNumbers({ page, totalPages, onChange }) {
  // Show at most 5 page buttons centered around current page
  const maxButtons = 5
  let start = Math.max(0, page - Math.floor(maxButtons / 2))
  const end = Math.min(totalPages, start + maxButtons)
  start = Math.max(0, end - maxButtons)

  const pages = Array.from({ length: end - start }, (_, i) => start + i)

  return (
    <div className="flex items-center gap-0.5">
      {pages.map(p => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
            p === page
              ? 'bg-blue-600/30 text-blue-300 border border-blue-500/30'
              : 'hover:bg-white/5 text-slate-500 hover:text-slate-300'
          }`}
        >
          {p + 1}
        </button>
      ))}
    </div>
  )
}
