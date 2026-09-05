import { describe, expect, it } from 'vitest'
import { escapeHtml, isRateLimited, validateText } from './security'

describe('security helpers', () => {
  it('escapes HTML text and attributes', () => {
    expect(escapeHtml(`<script>alert('x')</script>`)).toBe(
      '&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;'
    )
  })

  it('bounds trimmed text values', () => {
    expect(validateText('  hello  ', 5)).toBe('hello')
    expect(validateText('too long', 5)).toBeNull()
    expect(validateText(null, 5)).toBeNull()
  })

  it('limits requests within a time window', () => {
    const key = `security-test-${Date.now()}`
    expect(isRateLimited(key, 2, 1000, 100)).toBe(false)
    expect(isRateLimited(key, 2, 1000, 200)).toBe(false)
    expect(isRateLimited(key, 2, 1000, 300)).toBe(true)
    expect(isRateLimited(key, 2, 1000, 1200)).toBe(false)
  })
})
