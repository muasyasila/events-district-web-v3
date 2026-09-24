// Converts standalone social URLs into safe, on-site embed blocks before blog
// HTML is sanitized and saved. Inline links inside normal prose stay links.

export type SocialPlatform = 'youtube' | 'instagram' | 'facebook' | 'pinterest' | 'x' | 'tiktok'

interface SocialEmbed {
  platform: SocialPlatform
  label: string
  href: string
  iframeSrc: string
  title: string
}

const YOUTUBE_ID =
  /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&][^\s<>'"]*)?/i
const INSTAGRAM_POST = /https?:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i
const FACEBOOK_POST =
  /https?:\/\/(?:www\.)?facebook\.com\/(?:[^\s/]+\/posts\/\d+|permalink\.php\?story_fbid=|photo\.php\?fbid=)[^\s<>"']+/i
const PINTEREST_PIN = /https?:\/\/(?:www\.)?pinterest\.com\/pin\/(\d+)\/?/i
const X_STATUS = /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[^\s/]+\/status\/(\d+)/i
const TIKTOK_VIDEO = /https?:\/\/(?:www\.)?tiktok\.com\/@[^\s/]+\/video\/(\d+)/i

export function extractVideoId(href: string): string | null {
  const match = href.trim().match(YOUTUBE_ID)
  return match ? match[1] : null
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function identifySocialEmbed(value: string): SocialEmbed | null {
  const href = value.trim()
  const youtubeId = extractVideoId(href)
  if (youtubeId) {
    return {
      platform: 'youtube',
      label: 'YouTube',
      href,
      iframeSrc: `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`,
      title: 'YouTube video',
    }
  }

  const instagramMatch = href.match(INSTAGRAM_POST)
  if (instagramMatch) {
    return {
      platform: 'instagram',
      label: 'Instagram',
      href,
      iframeSrc: `https://www.instagram.com/${instagramMatch[1]}/${instagramMatch[2]}/embed`,
      title: 'Instagram post',
    }
  }

  if (FACEBOOK_POST.test(href)) {
    return {
      platform: 'facebook',
      label: 'Facebook',
      href,
      iframeSrc: `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(href)}&show_text=true&width=500`,
      title: 'Facebook post',
    }
  }

  const pinterestMatch = href.match(PINTEREST_PIN)
  if (pinterestMatch) {
    return {
      platform: 'pinterest',
      label: 'Pinterest',
      href,
      iframeSrc: `https://assets.pinterest.com/ext/embed.html?id=${pinterestMatch[1]}`,
      title: 'Pinterest pin',
    }
  }

  const xMatch = href.match(X_STATUS)
  if (xMatch) {
    return {
      platform: 'x',
      label: 'X / Twitter',
      href,
      iframeSrc: `https://platform.twitter.com/embed/Tweet.html?id=${xMatch[1]}`,
      title: 'X post',
    }
  }

  const tiktokMatch = href.match(TIKTOK_VIDEO)
  if (tiktokMatch) {
    return {
      platform: 'tiktok',
      label: 'TikTok',
      href,
      iframeSrc: `https://www.tiktok.com/player/v1/${tiktokMatch[1]}?description=1&music_info=1`,
      title: 'TikTok video',
    }
  }

  return null
}

function buildSocialEmbedMarkup(embed: SocialEmbed): string {
  const href = escapeAttribute(embed.href)
  const iframeSrc = escapeAttribute(embed.iframeSrc)
  const platformClass = `blog-embed-${embed.platform}`
  const heading =
    embed.platform === 'youtube'
      ? ''
      : `<div class="blog-embed-social-heading"><span class="blog-embed-kicker">${embed.label}</span></div>`

  return `
    <div class="blog-embed blog-embed-social ${platformClass}">
      ${heading}
      <div class="blog-embed-social-frame">
        <iframe src="${iframeSrc}" title="${embed.title}" frameborder="0" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
      </div>
      <div class="blog-embed-social-footer">
        <a href="${href}" target="_blank" rel="noopener noreferrer nofollow">View on ${embed.label}</a>
      </div>
    </div>
  `.trim()
}

function replaceStandaloneSocialBlocks(html: string): string {
  if (typeof DOMParser === 'undefined') return html

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const legacyYouTubeBlocks = Array.from(doc.querySelectorAll('.blog-embed-youtube'))

  for (const block of legacyYouTubeBlocks) {
    const legacyLink = block.querySelector('a[href]')
    const href = legacyLink?.getAttribute('href') || ''
    const embed = identifySocialEmbed(href)
    if (!embed) continue

    const replacement = doc.createElement('div')
    replacement.innerHTML = buildSocialEmbedMarkup(embed)
    block.replaceWith(replacement)
  }

  const anchors = Array.from(doc.querySelectorAll('a'))

  for (const anchor of anchors) {
    const href = anchor.getAttribute('href') || ''
    const embed = identifySocialEmbed(href)
    if (!embed) continue
    if (anchor.textContent?.trim() && anchor.textContent.trim() !== href.trim()) continue

    const replacement = doc.createElement('div')
    replacement.innerHTML = buildSocialEmbedMarkup(embed)
    const parent = anchor.parentElement
    if (
      parent &&
      ['P', 'DIV', 'LI'].includes(parent.tagName) &&
      parent.textContent?.trim() === href.trim()
    ) {
      parent.replaceWith(replacement)
    } else {
      anchor.replaceWith(replacement)
    }
  }

  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
  const replacements: Array<{ parent: HTMLElement; node: Text; embed: SocialEmbed }> = []

  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const text = node.textContent?.trim() || ''
    const embed = identifySocialEmbed(text)
    const parent = node.parentElement
    if (!embed || !parent || parent.tagName === 'A' || parent.textContent?.trim() !== text) continue

    if (['P', 'DIV', 'LI'].includes(parent.tagName)) {
      const replacement = doc.createElement('div')
      replacement.innerHTML = buildSocialEmbedMarkup(embed)
      parent.replaceWith(replacement)
    } else {
      replacements.push({ parent, node, embed })
    }
  }

  for (const item of replacements) {
    const replacement = doc.createElement('div')
    replacement.innerHTML = buildSocialEmbedMarkup(item.embed)
    item.parent.replaceChild(replacement, item.node)
  }

  return doc.body.innerHTML
}

function replaceStandaloneSocialFallback(html: string): string {
  let nextHtml = html.replace(
    /<div[^>]*class=(['"])[^'"]*blog-embed-youtube[^'"]*\1[^>]*>[\s\S]*?<a[^>]+href=(['"])(https?:\/\/[^'"\s<>]+)\2[^>]*>[\s\S]*?<\/a>[\s\S]*?<\/div>\s*<\/div>/gi,
    (match, _classQuote, _hrefQuote, href: string) => {
      const embed = identifySocialEmbed(href)
      return embed ? buildSocialEmbedMarkup(embed) : match
    }
  )

  nextHtml = nextHtml.replace(
    /<a\s+[^>]*href=(['"])(https?:\/\/[^'"\s<>]+)\1[^>]*>([\s\S]*?)<\/a>/gi,
    (match, _quote, href: string, label: string) => {
      const embed = identifySocialEmbed(href)
      return embed && (!label.trim() || label.trim() === href.trim())
        ? buildSocialEmbedMarkup(embed)
        : match
    }
  )

  return nextHtml.replace(
    /<p\s*[^>]*>\s*(https?:\/\/[^<\s"']+)\s*<\/p>/gi,
    (match, url: string) => {
      const embed = identifySocialEmbed(url)
      return embed ? buildSocialEmbedMarkup(embed) : match
    }
  )
}

export function autoEmbedSocial(html: string): string {
  if (!html) return html
  const domResult = replaceStandaloneSocialBlocks(html)
  return domResult !== html ? domResult : replaceStandaloneSocialFallback(html)
}

export const autoEmbedYouTube = autoEmbedSocial
