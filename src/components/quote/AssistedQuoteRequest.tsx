'use client'

import { useState } from 'react'
import { Calendar, Loader2, MessageCircle, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'
import type { CartItem } from '@/types/quote'

interface AssistedQuoteRequestProps {
  eventType?: string
  serviceId?: number
  guestCount?: number
  quoteToken?: string
  requestedItems?: CartItem[]
  buttonLabel?: string
  buttonClassName?: string
  compact?: boolean
  emphasis?: 'default' | 'strong'
}

interface RequestForm {
  name: string
  email: string
  phone: string
  eventDate: string
  budgetRange: string
  message: string
  preferredChannel: 'email' | 'phone' | 'whatsapp'
}

const initialForm: RequestForm = {
  name: '',
  email: '',
  phone: '',
  eventDate: '',
  budgetRange: '',
  message: '',
  preferredChannel: 'email',
}

export function AssistedQuoteRequest({
  eventType = '',
  serviceId,
  guestCount,
  quoteToken,
  requestedItems = [],
  buttonLabel = 'Need help? We can build your quote',
  buttonClassName,
  compact = false,
  emphasis = 'default',
}: AssistedQuoteRequestProps) {
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [form, setForm] = useState<RequestForm>(initialForm)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const emailValidation = validateAndFormatEmail(form.email)
    if (!form.name.trim() || !form.phone.trim() || !emailValidation.valid) {
      toast.error('Enter your name, email, phone, and a valid email address')
      return
    }

    setSending(true)
    try {
      const response = await fetch('/api/save-custom-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId || null,
          customer_name: form.name.trim(),
          customer_email: emailValidation.formattedEmail,
          customer_phone: form.phone.trim(),
          event_type: eventType || null,
          event_date: form.eventDate || null,
          guest_count: guestCount || null,
          budget_range: form.budgetRange.trim() || null,
          message: form.message.trim(),
          request_kind: 'assisted_quote',
          source: quoteToken ? 'saved_quote_assistance' : 'quote_assistance',
          quote_token: quoteToken || null,
          preferred_channel: form.preferredChannel,
          requested_items_snapshot: requestedItems,
        }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to send your request')
      toast.success('Your request is with the Events District team')
      setForm(initialForm)
      setOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to send your request')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          buttonClassName ||
          `inline-flex items-center justify-center gap-2 rounded-full border px-5 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${
            emphasis === 'strong' ? 'shadow-[0_4px_18px_rgba(212,175,55,0.18)]' : ''
          } hover:bg-foreground/5`
        }
        style={
          buttonClassName
            ? undefined
            : {
                borderColor: 'var(--gold-border)',
                background: emphasis === 'strong' ? 'rgba(212,175,55,0.12)' : 'transparent',
              }
        }
        aria-label={buttonLabel}
      >
        <MessageCircle size={compact ? 13 : 15} />
        {buttonLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border bg-background p-6"
            style={{ borderColor: 'var(--gold-border)' }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
                  A little help, personally
                </p>
                <h2 className="mt-2 text-2xl font-light text-foreground">
                  Need help building your quote?
                </h2>
                <p className="mt-2 text-sm leading-6 text-foreground/55">
                  Tell us what you&apos;re planning, what matters most, and what budget you have in
                  mind. A real person will discuss suitable options with you; we only update your
                  quote after agreeing the changes together.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-foreground/45 hover:bg-foreground/10"
                aria-label="Close request form"
              >
                <X size={18} />
              </button>
            </div>

            {quoteToken && (
              <div
                className="mb-5 rounded-lg border p-3 text-xs text-foreground/55"
                style={{ borderColor: 'var(--gold-border)' }}
              >
                We will include your saved selections so the team can start from what you already
                built. Your displayed price is a starting point, and you can ask us to shape the
                plan around your budget.
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-foreground/55">
                  Name *
                  <input
                    required
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                </label>
                <label className="text-xs text-foreground/55">
                  Email *
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                </label>
                <label className="text-xs text-foreground/55">
                  Phone *
                  <input
                    required
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                </label>
                <label className="text-xs text-foreground/55">
                  Event date
                  <input
                    type="date"
                    value={form.eventDate}
                    onChange={(event) => setForm({ ...form, eventDate: event.target.value })}
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                </label>
                <label className="text-xs text-foreground/55">
                  Budget range
                  <input
                    value={form.budgetRange}
                    onChange={(event) => setForm({ ...form, budgetRange: event.target.value })}
                    maxLength={120}
                    placeholder="e.g. KES 80,000–120,000 (optional)"
                    className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                  <span className="mt-1 block text-[10px] leading-4 text-foreground/40">
                    {BUDGET_CONVERSATION_COPY}
                  </span>
                </label>
                <label className="text-xs text-foreground/55">
                  Preferred contact
                  <select
                    value={form.preferredChannel}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        preferredChannel: event.target.value as RequestForm['preferredChannel'],
                      })
                    }
                    className="mt-1 w-full border-b border-foreground/20 bg-background py-2 text-sm text-foreground outline-none"
                  >
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs text-foreground/55">
                What would you like us to help plan?
                <textarea
                  value={form.message}
                  onChange={(event) => setForm({ ...form, message: event.target.value })}
                  rows={4}
                  placeholder="Share your vision, priorities, or anything you are unsure about."
                  className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent p-3 text-sm text-foreground outline-none"
                />
              </label>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full border px-5 py-3 text-[10px] uppercase tracking-widest text-foreground/65"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                  style={{ background: 'var(--gold-metallic)' }}
                >
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}{' '}
                  Send request
                </button>
              </div>
            </form>

            <p className="mt-5 flex items-center gap-2 text-[10px] text-foreground/35">
              <Calendar size={12} /> We will review your details and confirm the next step with you.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
