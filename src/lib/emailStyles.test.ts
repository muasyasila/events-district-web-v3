import { describe, expect, it } from 'vitest'
import { getButtonStyle, stripEmailEmoji, wrapInEmailTemplate } from './emailStyles'

describe('email CTA styling', () => {
  it('adds a client-compatible inline style to every CTA link', () => {
    const html = wrapInEmailTemplate(
      '<a href="/quote" class="button">View quote</a><a href="/contact" class="button">Contact us</a>',
      'Your quote'
    )

    expect(html.match(/class="button" style="/g)).toHaveLength(2)
    expect(html).toContain(`class="button" style="${getButtonStyle()}"`)
  })

  it('uses a high-contrast, sentence-case button treatment', () => {
    const style = getButtonStyle()

    expect(style).toContain(`background-color: ${'#D4AF37'}`)
    expect(style).toContain('color: #171717 !important')
    expect(style).toContain('border-radius: 10px')
    expect(style).toContain('text-transform: none')
    expect(style).toContain('padding: 14px 28px')
  })

  it('uses a single unboxed responsive layout that supports light and dark mode', () => {
    const html = wrapInEmailTemplate('<p>Content</p>', 'A subject')

    expect(html.match(/<table\b/g)).toHaveLength(1)
    expect(html).toContain('content="light dark"')
    expect(html).toContain('@media (prefers-color-scheme: dark)')
    expect(html).not.toContain('light only')
    expect(html).not.toContain('border-radius: 18px')
    expect(html).not.toContain('background-color: #F3F3F3')
    expect(html).toContain('width: 100%; max-width: 600px')
    expect(html).toContain('display: block !important; width: 100% !important')
  })

  it('strips emoji from email copy while preserving copyright symbols', () => {
    expect(
      stripEmailEmoji(`Hello \u{1F44B}, your quote expires \u{26A0}\u{FE0F} soon. © 2026`)
    ).toBe('Hello, your quote expires soon. © 2026')
  })
})
