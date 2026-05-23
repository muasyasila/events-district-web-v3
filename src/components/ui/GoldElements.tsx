// src/components/ui/GoldElements.tsx

export function GoldRule({ className = '' }: { className?: string }) {
  return (
    <div 
      className={`h-px flex-shrink-0 ${className}`} 
      style={{ background: 'var(--gold-metallic)' }} 
    />
  )
}

export function GoldBadge({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span 
      className={`text-[8px] px-2 py-0.5 rounded-full font-medium ${className}`}
      style={{ background: 'var(--gold-light)20', color: 'var(--gold-light)' }}
    >
      {children}
    </span>
  )
}

export function GoldButton({ children, onClick, className = '' }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-black transition-all hover:scale-105 ${className}`}
      style={{ background: 'var(--gold-metallic)', boxShadow: `0 4px 16px var(--gold-shadow)` }}
    >
      {children}
    </button>
  )
}

export function GoldLink({ children, href, className = '' }: { children: React.ReactNode; href: string; className?: string }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold transition-all hover:gap-2 ${className}`}
      style={{ color: 'var(--gold-light)' }}
    >
      {children}
    </a>
  )
}

// Re-export for convenience
export { GoldRule as default }