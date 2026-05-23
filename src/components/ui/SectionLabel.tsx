// src/components/ui/SectionLabel.tsx

import { GoldRule } from './GoldElements'  // Changed from './GoldRule' to './GoldElements'

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <GoldRule className="w-8" />
      <span className="text-[9px] uppercase tracking-[0.35em]" style={{ color: 'var(--gold-light)' }}>
        {children}
      </span>
    </div>
  )
}