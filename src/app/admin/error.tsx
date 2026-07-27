'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RefreshCw, LayoutDashboard } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const gold = useGold()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div
        className="w-full max-w-sm rounded-2xl border p-8 text-center"
        style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
      >
        <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={24} className="text-red-500" />
        </div>
        <h1 className="text-lg font-light text-foreground">Something went wrong</h1>
        {process.env.NODE_ENV !== 'production' && (
          <p className="text-xs text-foreground/40 mt-2 break-words">{error.message}</p>
        )}
        <div className="flex gap-3 mt-6">
          <button
            onClick={reset}
            className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black flex items-center justify-center gap-1.5"
            style={gold.getMetallicStyle()}
          >
            <RefreshCw size={12} /> Try again
          </button>
          <Link
            href="/admin/dashboard"
            className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border flex items-center justify-center gap-1.5"
            style={{ borderColor: gold.colors.border }}
          >
            <LayoutDashboard size={12} /> Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
