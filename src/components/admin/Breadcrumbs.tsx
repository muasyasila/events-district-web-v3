'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { getBreadcrumbTrail } from '@/lib/adminNav'

export function Breadcrumbs() {
  const pathname = usePathname()
  const trail = getBreadcrumbTrail(pathname || '')

  return (
    <nav className="flex items-center gap-1.5 text-xs min-w-0 overflow-hidden">
      {trail.map((item, i) => {
        const isLast = i === trail.length - 1
        return (
          <span key={item.href} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <ChevronRight size={12} className="text-foreground/25 shrink-0" />}
            {isLast ? (
              <span className="text-foreground truncate">{item.label}</span>
            ) : (
              <Link href={item.href} className="text-foreground/40 hover:text-foreground transition-colors truncate">
                {item.label}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}
