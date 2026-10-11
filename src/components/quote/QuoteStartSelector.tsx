'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Cake,
  Check,
  Flower2,
  GraduationCap,
  Heart,
  MessageCircle,
  Sparkles,
  Trees,
} from 'lucide-react'
import { AssistedQuoteRequest } from './AssistedQuoteRequest'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'

type EventOption = {
  id: string
  name: string
  summary: string
  detail: string
  href: string
  icon: typeof Heart
  supported: boolean
}

const EVENT_OPTIONS: EventOption[] = [
  {
    id: 'wedding',
    name: 'Wedding',
    summary: 'Ceremony and reception styling',
    detail:
      'Build a wedding quote with live pricing for decor, florals, lighting, seating, and more.',
    href: '/quote/wedding?build=true',
    icon: Heart,
    supported: true,
  },
  {
    id: 'birthday',
    name: 'Birthday',
    summary: 'A celebration designed around you',
    detail: 'Explore birthday styling, backdrops, balloons, florals, and celebration packages.',
    href: '/quote/birthday',
    icon: Cake,
    supported: true,
  },
  {
    id: 'graduation',
    name: 'Graduation',
    summary: 'Mark a milestone beautifully',
    detail: 'Plan achievement backdrops, celebration setups, and themed graduation styling.',
    href: '/quote/graduation',
    icon: GraduationCap,
    supported: true,
  },
  {
    id: 'picnic',
    name: 'Picnic',
    summary: 'Styled outdoor moments',
    detail: 'Price a picnic setup with styled seating, florals, grazing details, and more.',
    href: '/quote/picnic',
    icon: Trees,
    supported: true,
  },
  {
    id: 'traditional-ceremony',
    name: 'Traditional Ceremony',
    summary: 'A meaningful day, styled for your traditions',
    detail:
      'Build a ceremony quote from the active Traditional Ceremony catalog, with prices calculated as you choose items.',
    href: '/quote/traditional-ceremony?build=true',
    icon: Flower2,
    supported: false,
  },
  {
    id: 'other',
    name: 'Something else',
    summary: 'Corporate, shower, gala, or private event',
    detail:
      'Our instant builder is currently available for the five event types above. Tell us what you are planning and our team will create a tailored consultation.',
    href: '/contact?source=quote-selector',
    icon: MessageCircle,
    supported: false,
  },
]

export function QuoteStartSelector({
  traditionalCeremonyReady,
}: {
  traditionalCeremonyReady: boolean
}) {
  const [selectedId, setSelectedId] = useState('wedding')
  const availableEventCount = 4 + (traditionalCeremonyReady ? 1 : 0)
  const eventOptions = EVENT_OPTIONS.map((event) => {
    if (event.id === 'other') {
      return {
        ...event,
        detail: `Our instant builder is currently available for ${availableEventCount} event types. Tell us what you are planning and our team will create a tailored consultation.`,
      }
    }
    if (event.id !== 'traditional-ceremony') return event
    return {
      ...event,
      supported: traditionalCeremonyReady,
      href: traditionalCeremonyReady ? event.href : '/contact?source=quote-selector',
      detail: traditionalCeremonyReady
        ? event.detail
        : 'Our team is preparing the Traditional Ceremony catalog. You can still request a personal consultation.',
    }
  })
  const selectedEvent = eventOptions.find((event) => event.id === selectedId) ?? eventOptions[0]
  const SelectedIcon = selectedEvent.icon

  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-24 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <span className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
            Start your event plan
          </span>
          <h1 className="mt-4 text-4xl font-light leading-tight sm:text-5xl lg:text-6xl">
            What are you planning?
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-foreground/60 sm:text-lg">
            Choose your event type to enter the right planning experience. Instant quotes are
            available for {availableEventCount} event types, with live pricing and no obligation.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.72fr] lg:items-start">
          <div className="grid gap-3 sm:grid-cols-2">
            {EVENT_OPTIONS.map((event) => {
              const Icon = event.icon
              const isSelected = event.id === selectedId

              return (
                <button
                  key={event.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(event.id)}
                  className={`group min-h-36 rounded-2xl border p-5 text-left transition-colors ${
                    isSelected
                      ? 'border-[var(--gold-light)] bg-foreground/[0.06]'
                      : 'border-foreground/10 hover:border-[var(--gold-light)]/60 hover:bg-foreground/[0.03]'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      isSelected ? 'bg-[var(--gold-glow)]' : 'bg-foreground/5'
                    }`}
                  >
                    <Icon
                      size={18}
                      className={isSelected ? 'text-[var(--gold-light)]' : 'text-foreground/60'}
                    />
                  </span>
                  <span className="mt-5 flex items-center justify-between gap-3">
                    <span>
                      <span className="block text-lg font-light">{event.name}</span>
                      <span className="mt-1 block text-xs leading-5 text-foreground/50">
                        {event.summary}
                      </span>
                    </span>
                    {isSelected && (
                      <Check size={16} className="shrink-0 text-[var(--gold-light)]" />
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <aside className="border-t border-foreground/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-2">
            <div className="flex items-center gap-3">
              <SelectedIcon size={20} className="text-[var(--gold-light)]" />
              <span className="text-[10px] uppercase tracking-[0.3em] text-foreground/45">
                {selectedEvent.supported ? 'Instant quote available' : 'Consultation recommended'}
              </span>
            </div>
            <h2 className="mt-5 text-3xl font-light">{selectedEvent.name}</h2>
            <p className="mt-4 text-sm leading-7 text-foreground/60">{selectedEvent.detail}</p>

            <Link
              href={selectedEvent.href}
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-black"
              style={{
                background: 'var(--gold-metallic)',
                boxShadow: '0 4px 24px var(--gold-shadow)',
              }}
            >
              {selectedEvent.supported ? 'Start instant quote' : 'Book a consultation'}
              <ArrowRight size={16} />
            </Link>

            <div className="mt-8 flex items-start gap-3 border-t border-foreground/10 pt-5 text-xs leading-5 text-foreground/45">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-[var(--gold-light)]" />
              <span>
                {selectedEvent.supported
                  ? BUDGET_CONVERSATION_COPY
                  : 'We support many more event styles through a personal consultation.'}
              </span>
            </div>
            <div
              className="mt-7 rounded-2xl border p-4"
              style={{ borderColor: 'var(--gold-border)', background: 'rgba(212,175,55,0.04)' }}
            >
              <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--gold-light)]">
                Need help?
              </p>
              <p className="mt-2 text-sm font-light text-foreground">
                Let our team build the first version for you.
              </p>
              <p className="mt-2 text-xs leading-5 text-foreground/55">
                Share the basics, event details, and your priorities. We will review it and confirm
                the next step with you.
              </p>
              <div className="mt-4">
                <AssistedQuoteRequest
                  eventType={selectedEvent.name}
                  buttonLabel="Request a custom quote"
                  compact
                  emphasis="strong"
                />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
