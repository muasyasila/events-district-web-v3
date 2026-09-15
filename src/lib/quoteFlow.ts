export interface QuoteTokenCarrier {
  source_quote_token?: string | null
  token?: string | null
}

export function resolveQuoteToken(
  source: QuoteTokenCarrier | null | undefined,
  fallback: QuoteTokenCarrier | null | undefined
) {
  return (
    source?.source_quote_token ||
    source?.token ||
    fallback?.source_quote_token ||
    fallback?.token ||
    ''
  )
}

export function buildQuotePrivateLink(token: string, baseUrl = 'https://eventsdistrict.co.ke') {
  const cleanToken = token?.trim()
  if (!cleanToken) return ''
  return `${baseUrl.replace(/\/$/, '')}/quote/build/${cleanToken}`
}
