import { describe, it, expect } from 'vitest'
import {
  validateEmail,
  validateAndFormatEmail,
  isFreeEmail,
  getEmailProvider,
} from './emailValidation'

describe('validateEmail', () => {
  it('rejects an empty or whitespace-only string', () => {
    expect(validateEmail('').isValid).toBe(false)
    expect(validateEmail('   ').isValid).toBe(false)
  })

  it('rejects an email over 254 characters', () => {
    const longEmail = `${'a'.repeat(250)}@gmail.com`
    expect(validateEmail(longEmail).isValid).toBe(false)
  })

  it('rejects an email with no @ symbol', () => {
    expect(validateEmail('not-an-email').isValid).toBe(false)
  })

  it('rejects an email starting or ending with @', () => {
    expect(validateEmail('@gmail.com').isValid).toBe(false)
    expect(validateEmail('foo@').isValid).toBe(false)
  })

  it('rejects an email with more than one @', () => {
    expect(validateEmail('foo@bar@gmail.com').isValid).toBe(false)
  })

  it('rejects a local part with disallowed characters', () => {
    expect(validateEmail('foo bar@gmail.com').isValid).toBe(false)
  })

  it('rejects a domain with no dot', () => {
    expect(validateEmail('foo@gmailcom').isValid).toBe(false)
  })

  it('rejects a domain with an empty label (double dot)', () => {
    expect(validateEmail('foo@gmail..com').isValid).toBe(false)
  })

  it('rejects a domain with a single-character TLD', () => {
    expect(validateEmail('foo@gmail.c').isValid).toBe(false)
  })

  it('trims and lowercases before validating', () => {
    const result = validateEmail('  Foo@GMAIL.com  ')
    expect(result.isValid).toBe(true)
    expect(result.normalizedEmail).toBe('foo@gmail.com')
  })

  it('auto-corrects a known typo domain', () => {
    const result = validateEmail('foo@gmai.com')
    expect(result.isValid).toBe(true)
    expect(result.normalizedEmail).toBe('foo@gmail.com')
  })

  it('flags a non-listed domain as a company email with a warning, but still valid', () => {
    const result = validateEmail('foo@somecompany.co.ke')
    expect(result.isValid).toBe(true)
    expect(result.isCompanyEmail).toBe(true)
    expect(result.warning).toBeDefined()
  })

  it('does not warn for a known free provider', () => {
    const result = validateEmail('foo@yahoo.com')
    expect(result.isValid).toBe(true)
    expect(result.isCompanyEmail).toBe(false)
    expect(result.warning).toBeUndefined()
  })
})

describe('validateAndFormatEmail', () => {
  it('maps a valid result to { valid, formattedEmail }', () => {
    const result = validateAndFormatEmail('Foo@Gmail.com')
    expect(result.valid).toBe(true)
    expect(result.formattedEmail).toBe('foo@gmail.com')
  })

  it('maps an invalid result to { valid: false, error }', () => {
    const result = validateAndFormatEmail('not-an-email')
    expect(result.valid).toBe(false)
    expect(result.error).toBeDefined()
    expect(result.formattedEmail).toBeUndefined()
  })
})

describe('isFreeEmail', () => {
  it('returns true for a known free provider', () => {
    expect(isFreeEmail('foo@gmail.com')).toBe(true)
  })

  it('returns false for a company domain', () => {
    expect(isFreeEmail('foo@somecompany.co.ke')).toBe(false)
  })

  it('returns false for an invalid email rather than throwing', () => {
    expect(isFreeEmail('not-an-email')).toBe(false)
  })
})

describe('getEmailProvider', () => {
  it('returns the normalized domain for a valid email', () => {
    expect(getEmailProvider('foo@GMAIL.com')).toBe('gmail.com')
  })

  it('returns null for an invalid email', () => {
    expect(getEmailProvider('not-an-email')).toBeNull()
  })
})
