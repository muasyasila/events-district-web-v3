'use client'

import { PORTFOLIO_ICON_MAP, PORTFOLIO_ICON_NAMES } from '@/lib/portfolioIcons'
import { useGold } from '@/hooks/useGold'

interface IconPickerProps {
  value: string
  onChange: (icon: string) => void
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const gold = useGold()

  return (
    <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
      {PORTFOLIO_ICON_NAMES.map((name) => {
        const Icon = PORTFOLIO_ICON_MAP[name]
        const isSelected = value === name
        return (
          <button
            key={name}
            type="button"
            onClick={() => onChange(name)}
            title={name}
            className="aspect-square rounded-lg border flex items-center justify-center transition-all hover:scale-105"
            style={
              isSelected
                ? { background: gold.colors.metallic, borderColor: gold.colors.metallic }
                : { borderColor: gold.colors.border }
            }
          >
            <Icon size={16} className={isSelected ? 'text-black' : 'text-foreground/60'} />
          </button>
        )
      })}
    </div>
  )
}
