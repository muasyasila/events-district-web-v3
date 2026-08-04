import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { generateUnsubscribeToken, verifyUnsubscribeToken } from './unsubscribeToken'

const ORIGINAL_UNSUBSCRIBE_SECRET = process.env.UNSUBSCRIBE_SECRET
const ORIGINAL_RESEND_API_KEY = process.env.RESEND_API_KEY

describe('unsubscribeToken', () => {
  beforeEach(() => {
    process.env.UNSUBSCRIBE_SECRET = 'test-secret'
    delete process.env.RESEND_API_KEY
  })

  afterEach(() => {
    process.env.UNSUBSCRIBE_SECRET = ORIGINAL_UNSUBSCRIBE_SECRET
    process.env.RESEND_API_KEY = ORIGINAL_RESEND_API_KEY
  })

  describe('generateUnsubscribeToken', () => {
    it('is deterministic for the same email', () => {
      const a = generateUnsubscribeToken('foo@bar.com')
      const b = generateUnsubscribeToken('foo@bar.com')
      expect(a).toBe(b)
    })

    it('normalizes case and whitespace before hashing', () => {
      const a = generateUnsubscribeToken('foo@bar.com')
      const b = generateUnsubscribeToken('  Foo@Bar.com  ')
      expect(a).toBe(b)
    })

    it('produces different tokens for different emails', () => {
      const a = generateUnsubscribeToken('foo@bar.com')
      const b = generateUnsubscribeToken('baz@bar.com')
      expect(a).not.toBe(b)
    })

    it('falls back to RESEND_API_KEY when UNSUBSCRIBE_SECRET is unset', () => {
      delete process.env.UNSUBSCRIBE_SECRET
      process.env.RESEND_API_KEY = 'resend-fallback-secret'
      expect(() => generateUnsubscribeToken('foo@bar.com')).not.toThrow()
    })

    it('throws when neither UNSUBSCRIBE_SECRET nor RESEND_API_KEY is set', () => {
      delete process.env.UNSUBSCRIBE_SECRET
      delete process.env.RESEND_API_KEY
      expect(() => generateUnsubscribeToken('foo@bar.com')).toThrow()
    })
  })

  describe('verifyUnsubscribeToken', () => {
    it('returns false immediately for a null or undefined token', () => {
      expect(verifyUnsubscribeToken('foo@bar.com', null)).toBe(false)
      expect(verifyUnsubscribeToken('foo@bar.com', undefined)).toBe(false)
    })

    it('returns true for a token generated for the same email', () => {
      const token = generateUnsubscribeToken('foo@bar.com')
      expect(verifyUnsubscribeToken('foo@bar.com', token)).toBe(true)
    })

    it('returns true when the email differs only by case/whitespace', () => {
      const token = generateUnsubscribeToken('foo@bar.com')
      expect(verifyUnsubscribeToken('  Foo@Bar.com  ', token)).toBe(true)
    })

    it('returns false for a token generated for a different email', () => {
      const token = generateUnsubscribeToken('foo@bar.com')
      expect(verifyUnsubscribeToken('someone-else@bar.com', token)).toBe(false)
    })

    it('is case-sensitive on the token itself', () => {
      const token = generateUnsubscribeToken('foo@bar.com')
      expect(verifyUnsubscribeToken('foo@bar.com', token.toUpperCase())).toBe(false)
    })
  })
})
