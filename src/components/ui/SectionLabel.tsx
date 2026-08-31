// src/components/ui/SectionLabel.tsx

export function SectionLabel({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`mb-5 ${className}`}>
      <span className="text-[9px] uppercase tracking-[0.35em]" style={{ color: 'var(--gold-light)' }}>
        {children}
      </span>
    </div>
  )
}