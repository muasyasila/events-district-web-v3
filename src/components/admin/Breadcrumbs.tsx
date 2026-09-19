'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { getBreadcrumbTrail } from '@/lib/adminNav'

export function Breadcrumbs() {
  const pathname = usePathname()
  const trail = getBreadcrumbTrail(pathname || '')

  return (
    <nav className="flex min-w-0 items-center gap-1.5 overflow-hidden text-[11px] tracking-[0.14em] uppercase">
      {trail.map((item, i) => {
        const isLast = i === trail.length - 1
        return (
          <span key={item.href} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <ChevronRight size={11} className="shrink-0 text-foreground/25" />}
            {isLast ? (
              <span className="truncate text-foreground/80">{item.label}</span>
            ) : (
              <Link
                href={item.href}
                className="truncate text-foreground/40 transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}
