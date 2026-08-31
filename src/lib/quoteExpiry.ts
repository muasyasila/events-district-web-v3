export interface QuoteExpiryCandidate {
  status?: string | null
  expires_at?: string | null
}

export function isQuoteExpired(quote: QuoteExpiryCandidate | null | undefined): boolean {
  if (!quote) {
    return true
  }

  if (quote.status === 'expired') {
    return true
  }

  const expiresAt = quote.expires_at ? new Date(quote.expires_at) : null
  if (!expiresAt || Number.isNaN(expiresAt.getTime())) {
    return false
  }

  return expiresAt.getTime() < Date.now()
}

export function getEffectiveQuoteStatus(quote: QuoteExpiryCandidate | null | undefined): string {
  if (!quote) {
    return 'expired'
  }

  if (quote.status === 'expired' || isQuoteExpired(quote)) {
    return 'expired'
  }

  return quote.status === 'contacted' ? 'contacted' : 'active'
}
