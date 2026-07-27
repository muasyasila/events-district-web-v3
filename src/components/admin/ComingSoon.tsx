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
      className="rounded-2xl border py-20 px-6 text-center"
      style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
    >
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
        style={gold.getMetallicStyle()}
      >
        <Icon size={26} className="text-black" />
      </div>
      <GoldBadge className="mb-3 inline-block">Coming Soon</GoldBadge>
      <h2 className="text-xl font-light text-foreground mt-2">{title}</h2>
      <p className="text-foreground/40 text-sm mt-2 max-w-md mx-auto">{description}</p>
    </div>
  )
}
