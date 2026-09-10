'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { WifiOff, Home, RefreshCw } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

const subscribeToNetworkStatus = (onStoreChange: () => void) => {
  window.addEventListener('online', onStoreChange)
  window.addEventListener('offline', onStoreChange)

  return () => {
    window.removeEventListener('online', onStoreChange)
    window.removeEventListener('offline', onStoreChange)
  }
}

const getNetworkStatus = () => navigator.onLine

export default function OfflinePage() {
  const gold = useGold()
  const isOnline = useSyncExternalStore(subscribeToNetworkStatus, getNetworkStatus, () => true)

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navigation spacer */}
      <div className="h-20" />

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl">
          {/* Icon */}
          <div className="text-center mb-8">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: gold.colors.glow,
              }}
            >
              <WifiOff size={32} style={{ color: gold.colors.light }} />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-light mb-3">You&apos;re Offline</h1>
            <p className="text-lg text-foreground/60 font-light leading-relaxed max-w-xl mx-auto">
              {isOnline
                ? "You're back online! You can refresh the page or navigate to continue."
                : "It looks like you've lost your internet connection. Check your network and try again."}
            </p>
          </div>

          {/* Status indicator */}
          <div
            className="p-6 rounded-xl border mb-8 text-center flex items-center justify-center gap-3"
            style={{
              borderColor: gold.colors.border,
              backgroundColor: gold.colors.glow,
            }}
          >
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm">
              Status: <span className="font-medium">{isOnline ? 'Online' : 'Offline'}</span>
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <button
              onClick={() => window.location.reload()}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider text-black transition-all hover:shadow-lg"
              style={{
                background: gold.colors.light,
              }}
            >
              <RefreshCw size={16} />
              Refresh Page
            </button>
            <Link
              href="/"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider border transition-all hover:opacity-70"
              style={{
                borderColor: gold.colors.border,
              }}
            >
              <Home size={16} />
              Go to Home
            </Link>
          </div>

          {/* Tips */}
          <div
            className="p-8 rounded-xl border"
            style={{
              borderColor: gold.colors.border,
              backgroundColor: gold.colors.glow,
            }}
          >
            <h3 className="text-lg font-light mb-4">Connection Troubleshooting</h3>
            <ul className="space-y-3 text-sm text-foreground/70">
              <li className="flex gap-3">
                <span className="font-medium text-foreground flex-shrink-0">1.</span>
                <span>Check if your WiFi or mobile data is connected</span>
              </li>
              <li className="flex gap-3">
                <span className="font-medium text-foreground flex-shrink-0">2.</span>
                <span>Try turning airplane mode off and on again</span>
              </li>
              <li className="flex gap-3">
                <span className="font-medium text-foreground flex-shrink-0">3.</span>
                <span>Restart your router or mobile hotspot</span>
              </li>
              <li className="flex gap-3">
                <span className="font-medium text-foreground flex-shrink-0">4.</span>
                <span>Refresh this page once you have a stable connection</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
