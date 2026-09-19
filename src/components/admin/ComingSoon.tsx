'use client'

import { LucideIcon } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { GoldBadge } from '@/components/ui/GoldElements'

interface ComingSoonProps {
  icon: LucideIcon
  title: string
  description: string
}

export function ComingSoon({ icon: Icon, title, description }: ComingSoonProps) {
  const gold = useGold()

  return (
    <div
      className="rounded-2xl border bg-background/80 px-6 py-20 text-center shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
      style={{ borderColor: gold.colors.border }}
    >
      <div
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full shadow-sm"
        style={gold.getMetallicStyle()}
      >
        <Icon size={26} className="text-black" />
      </div>
      <GoldBadge className="mb-3 inline-block">Coming Soon</GoldBadge>
      <h2 className="mt-2 text-xl font-light text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-foreground/40">{description}</p>
    </div>
  )
}
