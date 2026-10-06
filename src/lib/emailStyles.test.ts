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

  it('uses a centered presentation-table layout with inline styles', () => {
    const html = wrapInEmailTemplate('<p>Content</p>', 'A subject')

    expect(html).toContain('<table role="presentation" width="100%"')
    expect(html).toContain('class="container" width="600"')
    expect(html).toContain('class="content" style="')
  })

  it('strips emoji from email copy while preserving copyright symbols', () => {
    expect(stripEmailEmoji('Hello 👋, your quote expires ⚠️ soon. © 2026')).toBe(
      'Hello, your quote expires soon. © 2026'
    )
  })
})
