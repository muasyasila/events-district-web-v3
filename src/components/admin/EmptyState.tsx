'use client'

import { LucideIcon } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  const gold = useGold()

  return (
    <div className="text-center py-16 px-4">
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
        style={{ background: gold.colors.glow }}
      >
        <Icon size={24} className="text-foreground/30" />
      </div>
      <p className="text-foreground/70 font-light">{title}</p>
      {description && (
        <p className="text-foreground/40 text-sm mt-1 max-w-sm mx-auto">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
