'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const gold = useGold()
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  if (pageCount <= 1) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  const pageNumbers: number[] = []
  const windowSize = 5
  let from = Math.max(1, page - Math.floor(windowSize / 2))
  const to = Math.min(pageCount, from + windowSize - 1)
  from = Math.max(1, to - windowSize + 1)
  for (let p = from; p <= to; p++) pageNumbers.push(p)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
      <p className="text-[11px] text-foreground/40">
        Showing {start}–{end} of {total}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-1.5 rounded-full border disabled:opacity-30 hover:bg-foreground/5 transition-colors"
          style={{ borderColor: gold.colors.border }}
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </button>
        {pageNumbers.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`w-7 h-7 rounded-full text-[11px] transition-all ${
              p === page ? 'text-black' : 'text-foreground/50 hover:bg-foreground/5'
            }`}
            style={p === page ? gold.getMetallicStyle() : undefined}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="p-1.5 rounded-full border disabled:opacity-30 hover:bg-foreground/5 transition-colors"
          style={{ borderColor: gold.colors.border }}
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
