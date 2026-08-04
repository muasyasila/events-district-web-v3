// src/lib/unsubscribeToken.ts
// Server-only: signs/verifies newsletter unsubscribe links so that
// GET /api/newsletter/unsubscribe?email=...&token=... can't be used to
// unsubscribe an address the requester doesn't control. The token is a
// deterministic HMAC of the email, so no database column or lookup is
// needed to generate or verify it.

import { createHmac } from 'crypto'

function getSecret(): string {
  const secret = process.env.UNSUBSCRIBE_SECRET || process.env.RESEND_API_KEY
  if (!secret) {
    throw new Error(
      'Missing UNSUBSCRIBE_SECRET (or RESEND_API_KEY as fallback) environment variable.'
    )
  }
  return secret
}

export function generateUnsubscribeToken(email: string): string {
  return createHmac('sha256', getSecret()).update(email.trim().toLowerCase()).digest('hex')
}

export function verifyUnsubscribeToken(email: string, token: string | null | undefined): boolean {
  if (!token) return false
  return token === generateUnsubscribeToken(email)
}
