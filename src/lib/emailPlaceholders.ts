// src/lib/emailPlaceholders.ts
// Server-only: shared {{placeholder}} substitution for outbound email HTML.
// Calls generateUnsubscribeToken(), which reads a server env secret - never
// import this into a 'use client' file. Client-side previews use their own
// small cosmetic substitution with a fake unsubscribe URL instead.

import { formatDate } from './emailStyles'
import { generateUnsubscribeToken } from './unsubscribeToken'
import type { PlaceholderData } from '@/types/quote'

export function replaceAllPlaceholders(html: string, data: PlaceholderData): string {
  const now = new Date()
  const recipient = data.customerEmail || data.email || data.customer_email || ''

  return html
    .replace(/\{\{name\}\}/g, data.customerName || data.name || data.customer_name || 'there')
    .replace(/\{\{email\}\}/g, recipient)
    .replace(
      /\{\{total\}\}/g,
      data.quoteTotal?.toLocaleString() ||
        data.total?.toLocaleString() ||
        data.total_price?.toLocaleString() ||
        '0'
    )
    .replace(/\{\{link\}\}/g, data.privateLink || data.link || 'https://eventsdistrict.co.ke')
    .replace(/\{\{expires_at\}\}/g, data.expiresAt ? formatDate(data.expiresAt) : 'N/A')
    .replace(/\{\{quote_token\}\}/g, data.quoteToken || data.token || '')
    .replace(/\{\{timestamp\}\}/g, now.toLocaleString())
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{year\}\}/g, now.getFullYear().toString())
    .replace(/\{\{site_name\}\}/g, 'Events District')
    .replace(/\{\{site_url\}\}/g, 'https://eventsdistrict.co.ke')
    .replace(/\{\{support_email\}\}/g, 'hello@eventsdistrict.co.ke')
    .replace(/\{\{phone\}\}/g, '+254 768 842 000')
    .replace(/\{\{whatsapp\}\}/g, '+254 768 842 000')
    .replace(
      /\{\{unsubscribe_link\}\}/g,
      recipient
        ? `https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${encodeURIComponent(recipient)}&token=${generateUnsubscribeToken(recipient)}`
        : 'https://eventsdistrict.co.ke'
    )
}
