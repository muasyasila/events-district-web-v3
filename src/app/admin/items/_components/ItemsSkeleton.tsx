'use client'

import { Skeleton } from '@/components/admin/Skeleton'
import { useGold } from '@/hooks/useGold'

export function ItemsSkeleton() {
  const gold = useGold()

  return (
    <div>
      {/* mobile cards */}
      <div className="md:hidden grid gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border p-5" style={{ borderColor: gold.colors.border }}>
            <Skeleton className="h-5 w-1/3 mb-3" />
            <Skeleton className="h-3 w-1/4 mb-4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>

      {/* desktop table */}
      <div className="hidden md:block rounded-xl border overflow-hidden" style={{ borderColor: gold.colors.border }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 px-4 py-3 border-b last:border-0"
            style={{ borderColor: gold.colors.border }}
          >
            <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
    </div>
  )
}
