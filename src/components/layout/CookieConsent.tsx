'use client'

import Link from 'next/link'
import { Check, Cookie, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const CONSENT_STORAGE_KEY = 'events-district-cookie-consent'
const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
type ConsentChoice = 'accepted' | 'declined'

interface CookieConsentProps {
  children: React.ReactNode
}

export default function CookieConsent({ children }: CookieConsentProps) {
  const pathname = usePathname()
  const [choice, setChoice] = useState<ConsentChoice | null>(null)
  const [hasResolvedConsent, setHasResolvedConsent] = useState(false)

  useEffect(() => {
    const cookieChoice = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith(`${CONSENT_STORAGE_KEY}=`))
      ?.split('=')[1]
    const localStorageChoice = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    const savedChoice = cookieChoice || localStorageChoice

    if (savedChoice === 'accepted' || savedChoice === 'declined') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the browser-only consent choice after hydration
      setChoice(savedChoice)
    }

    // Resolve after storage has been checked so the banner cannot flash on refresh.
    setHasResolvedConsent(true)
  }, [])

  const saveChoice = (nextChoice: ConsentChoice) => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, nextChoice)
    document.cookie = `${CONSENT_STORAGE_KEY}=${nextChoice}; max-age=${CONSENT_COOKIE_MAX_AGE}; path=/; samesite=lax`
    setChoice(nextChoice)
  }

  const isAdminRoute = pathname?.startsWith('/admin')

  return (
    <>
      {hasResolvedConsent && choice === 'accepted' && children}

      {hasResolvedConsent && !isAdminRoute && choice === null && (
        <aside
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed inset-x-4 bottom-4 z-[250] mx-auto max-w-3xl rounded-2xl border bg-background/95 p-5 shadow-2xl backdrop-blur-xl md:inset-x-auto md:right-6 md:bottom-6 md:left-6 md:p-6"
          style={{ borderColor: 'var(--gold-border)' }}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-4">
              <div
                className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--gold-glow)' }}
              >
                <Cookie size={19} className="text-[var(--gold-light)]" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">A little privacy preference</p>
                <p className="mt-1 max-w-xl text-sm leading-6 text-foreground/60">
                  We use essential storage to keep the site working. With your permission, we also
                  use privacy-conscious analytics to understand which pages help visitors most.
                </p>
                <Link
                  href="/privacy#cookies"
                  className="mt-2 inline-block text-xs text-[var(--gold-light)] hover:underline"
                >
                  Read our cookie policy
                </Link>
              </div>
            </div>
            <div className="flex shrink-0 gap-2 sm:pt-1">
              <button
                type="button"
                onClick={() => saveChoice('declined')}
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-foreground/5"
                style={{ borderColor: 'var(--gold-border)' }}
              >
                <X size={14} aria-hidden="true" />
                Essential only
              </button>
              <button
                type="button"
                onClick={() => saveChoice('accepted')}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-black"
                style={{ background: 'var(--gold-metallic)' }}
              >
                <Check size={14} aria-hidden="true" />
                Allow Cookies
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  )
}
