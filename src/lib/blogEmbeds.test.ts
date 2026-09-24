import { describe, expect, it } from 'vitest'
import { autoEmbedSocial, autoEmbedYouTube, extractVideoId } from './blogEmbeds'

describe('extractVideoId', () => {
  it('extracts a standard youtube watch link', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('extracts a youtu.be short link', () => {
    expect(extractVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('extracts a youtube shorts link', () => {
    expect(extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('returns null for non-youtube links', () => {
    expect(extractVideoId('https://example.com/video')).toBeNull()
  })
})

describe('autoEmbedYouTube', () => {
  it('converts a direct youtube URL text node to an embed wrapper', () => {
    const html = '<p>https://www.youtube.com/watch?v=dQw4w9WgXcQ</p>'
    const result = autoEmbedYouTube(html)
    expect(result).toContain('blog-embed-youtube')
    expect(result).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ')
  })

  it('converts a wrapped youtube link to an embed wrapper', () => {
    const html =
      '<p><a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ">https://www.youtube.com/watch?v=dQw4w9WgXcQ</a></p>'
    const result = autoEmbedYouTube(html)
    expect(result).toContain('blog-embed-youtube')
    expect(result).toContain('dQw4w9WgXcQ')
  })

  it('keeps the player primary and the YouTube link secondary', () => {
    const result = autoEmbedYouTube('<p>https://youtu.be/dQw4w9WgXcQ</p>')
    expect(result).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(result).toContain('View on YouTube')
    expect(result).toContain('blog-embed-social-footer')
    expect(result).not.toContain('Embedded on Events District')
    expect(result).not.toContain('Keep reading here')
  })

  it('converts supported social URLs into branded on-site iframe blocks', () => {
    const result = autoEmbedSocial(
      '<p>https://www.instagram.com/reel/ABC123/</p><p>https://x.com/events/status/123456789</p><p>https://www.pinterest.com/pin/123456789/</p>'
    )
    expect(result).toContain('instagram.com/reel/ABC123/embed')
    expect(result).toContain('platform.twitter.com/embed/Tweet.html?id=123456789')
    expect(result).toContain('assets.pinterest.com/ext/embed.html?id=123456789')
  })
})
