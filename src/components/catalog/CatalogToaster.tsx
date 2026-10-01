'use client'

import { Toaster } from 'sonner'

export function CatalogToaster() {
  return (
    <Toaster
      position="top-center"
      closeButton
      duration={4500}
      toastOptions={{
        classNames: {
          toast: 'border-[var(--gold-border)] bg-background text-foreground shadow-2xl',
          title: 'text-sm font-medium text-foreground',
          description: 'text-xs text-foreground/55',
          actionButton: 'bg-[var(--gold-metallic)] text-black font-bold',
          closeButton:
            'border-foreground/15 bg-background text-foreground/50 hover:text-foreground',
        },
      }}
    />
  )
}
