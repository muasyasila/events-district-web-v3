'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RefreshCw, Home, Wifi, Clock, Mail, Phone } from 'lucide-react'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

function getErrorDetails(error: Error): {
  title: string
  description: string
  icon: typeof AlertTriangle
  suggestion: string
  isNetworkError: boolean
} {
  const message = error.message?.toLowerCase() || ''

  if (message.includes('network') || message.includes('offline') || message.includes('fetch')) {
    return {
      title: 'Network Connection Error',
      description:
        "We couldn't reach our servers. Please check your internet connection and try again.",
      icon: Wifi,
      suggestion: 'Check your connection and refresh the page.',
      isNetworkError: true,
    }
  }

  if (message.includes('timeout')) {
    return {
      title: 'Request Timeout',
      description:
        'The request took too long to complete. Our servers might be busy or your connection is slow.',
      icon: Clock,
      suggestion: 'Wait a moment and try again, or refresh the page.',
      isNetworkError: false,
    }
  }

  return {
    title: 'Something Went Wrong',
    description:
      'We encountered an unexpected error while processing your request. Our team has been notified.',
    icon: AlertTriangle,
    suggestion: 'Try refreshing the page or contact our support team for assistance.',
    isNetworkError: false,
  }
}

export default function PublicError({ error, reset }: ErrorPageProps) {
  const errorDetails = getErrorDetails(error)
  const ErrorIcon = errorDetails.icon

  useEffect(() => {
    console.error('[PublicError]', error)
  }, [error])

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-background text-foreground flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl">
          {/* Icon */}
          <div className="text-center mb-8">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: 'var(--gold-glow)',
              }}
            >
              <ErrorIcon size={32} style={{ color: 'var(--gold-light)' }} />
            </div>
          </div>

          {/* Heading and description */}
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-light mb-3">{errorDetails.title}</h1>
            <p className="text-lg text-foreground/60 font-light leading-relaxed max-w-xl mx-auto">
              {errorDetails.description}
            </p>
          </div>

          {/* Suggestion */}
          <div
            className="p-6 rounded-xl border mb-8 text-center"
            style={{
              borderColor: 'var(--gold-border)',
              backgroundColor: 'var(--gold-glow)',
            }}
          >
            <p className="text-sm text-foreground/70">
              <span className="font-medium">What you can do:</span> {errorDetails.suggestion}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <button
              onClick={reset}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider text-black transition-all hover:shadow-lg"
              style={{
                background: 'var(--gold-metallic)',
              }}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
            <Link
              href="/"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider border transition-all hover:opacity-70"
              style={{
                borderColor: 'var(--gold-border)',
              }}
            >
              <Home size={16} />
              Go to Home
            </Link>
          </div>

          {/* Error details for development */}
          {process.env.NODE_ENV !== 'production' && (
            <div
              className="p-6 rounded-xl border font-mono text-xs mb-8"
              style={{
                borderColor: 'var(--gold-border)',
                backgroundColor: 'var(--gold-glow)',
              }}
            >
              <p className="text-foreground/50 mb-2">Error Details (Development Only):</p>
              <p className="text-foreground/70 break-words">{error.message}</p>
              {error.digest && <p className="text-foreground/50 mt-2">ID: {error.digest}</p>}
            </div>
          )}

          {/* Contact support */}
          <div
            className="p-8 rounded-xl border text-center"
            style={{
              borderColor: 'var(--gold-border)',
              backgroundColor: 'var(--gold-glow)',
            }}
          >
            <h3 className="text-lg font-light mb-4">Still Need Help?</h3>
            <p className="text-sm text-foreground/70 mb-6">
              Contact our events team. We&apos;re always happy to assist.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <a
                href="mailto:hello@eventsdistrict.co.ke"
                className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
                style={{ color: 'var(--gold-light)' }}
              >
                <Mail size={16} />
                hello@eventsdistrict.co.ke
              </a>
              <div
                className="w-px h-6 hidden sm:block"
                style={{ backgroundColor: 'var(--gold-border)' }}
              />
              <a
                href="tel:+254700000000"
                className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
                style={{ color: 'var(--gold-light)' }}
              >
                <Phone size={16} />
                +254 700 000 000
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
