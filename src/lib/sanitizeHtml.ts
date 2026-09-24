// src/lib/sanitizeHtml.ts
// Client-only: sanitizes HTML before it's ever passed to dangerouslySetInnerHTML.
// Used for admin previews of newsletter campaigns / email templates, whose
// content could otherwise carry a script/XSS payload into an authenticated
// admin session.

import DOMPurify from 'dompurify'

const SAFE_STYLE_PROPERTIES = new Set([
  'align-items',
  'animation',
  'animation-delay',
  'animation-duration',
  'animation-iteration-count',
  'animation-name',
  'background',
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'border',
  'border-bottom',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'border-collapse',
  'border-color',
  'border-left',
  'border-radius',
  'border-right',
  'border-spacing',
  'border-style',
  'border-top',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-width',
  'bottom',
  'box-shadow',
  'box-sizing',
  'clear',
  'color',
  'cursor',
  'display',
  'filter',
  'flex',
  'flex-direction',
  'font',
  'font-family',
  'font-size',
  'font-style',
  'font-variant-numeric',
  'font-weight',
  'gap',
  'grid-column',
  'grid-row',
  'height',
  'justify-content',
  'left',
  'letter-spacing',
  'line-height',
  'margin',
  'margin-bottom',
  'margin-left',
  'margin-right',
  'margin-top',
  'max-height',
  'max-width',
  'min-height',
  'min-width',
  'object-fit',
  'object-position',
  'opacity',
  'overflow',
  'overflow-x',
  'overflow-y',
  'padding',
  'table-layout',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'position',
  'right',
  'text-align',
  'text-decoration',
  'text-transform',
  'top',
  'transform',
  'transform-origin',
  'transition',
  'vertical-align',
  'white-space',
  'width',
  'word-break',
  'z-index',
])

const DANGEROUS_CSS_PATTERN =
  /expression\s*\(|javascript:|vbscript:|data\s*:\s*text\/html|@import|@charset|behavior\s*:|-moz-binding|url\s*\(\s*['"]?\s*(javascript:|vbscript:|data:text\/html)/i

function sanitizeCssValue(value: string): string {
  const css = value.replace(/\s+/g, ' ').trim()
  if (!css || DANGEROUS_CSS_PATTERN.test(css)) return ''

  const declarations: string[] = []
  for (const declaration of css.split(';')) {
    const trimmed = declaration.trim()
    if (!trimmed) continue

    const match = trimmed.match(/^([a-z-]+)\s*:\s*(.+)$/i)
    if (!match) continue

    const property = match[1].trim().toLowerCase()
    const cssValue = match[2].trim()
    if (!SAFE_STYLE_PROPERTIES.has(property) || !cssValue || DANGEROUS_CSS_PATTERN.test(cssValue)) {
      continue
    }

    declarations.push(`${property}: ${cssValue}`)
  }

  return declarations.join('; ')
}

function sanitizeCssText(cssText: string): string {
  const css = cssText.replace(/\s+/g, ' ').trim()
  if (!css || DANGEROUS_CSS_PATTERN.test(css)) return ''
  return css
}

export function sanitizeEmailHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target'], // email templates commonly open links in a new tab
  })
}

// Blog post content is also admin-authored (same trust level as email/newsletter
// content) but additionally allows safe HTML/CSS for layout styling and approved
// social <iframe>s - see blogEmbeds.ts, which rewrites standalone social URLs
// before this function ever runs. Scripts, inline event handlers, and dangerous
// CSS are stripped before content reaches the public blog page.
DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    const src = (node as Element).getAttribute?.('src') || ''
    const isApprovedEmbed = [
      /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//,
      /^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[^/]+\/embed$/,
      /^https:\/\/www\.facebook\.com\/plugins\/post\.php\?/,
      /^https:\/\/assets\.pinterest\.com\/ext\/embed\.html\?id=\d+$/,
      /^https:\/\/platform\.twitter\.com\/embed\/Tweet\.html\?/,
      /^https:\/\/www\.tiktok\.com\/player\/v1\/\d+/,
    ].some((pattern) => pattern.test(src))
    if (!isApprovedEmbed) node.parentNode?.removeChild(node)
    return
  }

  if (data.tagName === 'style') {
    const safeCss = sanitizeCssText(node.textContent || '')
    if (!safeCss) {
      node.parentNode?.removeChild(node)
      return
    }

    node.textContent = safeCss
  }

  if (['script', 'object', 'embed', 'svg', 'math'].includes(data.tagName)) {
    node.parentNode?.removeChild(node)
  }
})

DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
  const attrName = String(data.attrName || '').toLowerCase()

  if (attrName === 'style') {
    const sanitizedValue = sanitizeCssValue(String(data.attrValue || ''))
    if (!sanitizedValue) {
      node.removeAttribute(data.attrName)
      return
    }

    node.setAttribute(data.attrName, sanitizedValue)
    return
  }

  if (attrName.startsWith('on')) {
    node.removeAttribute(data.attrName)
  }
})

export function sanitizeBlogHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'a',
      'b',
      'blockquote',
      'br',
      'code',
      'div',
      'em',
      'figcaption',
      'figure',
      'h1',
      'h2',
      'h3',
      'h4',
      'hr',
      'i',
      'iframe',
      'img',
      'li',
      'ol',
      'p',
      'pre',
      'span',
      'strong',
      'style',
      'table',
      'tbody',
      'td',
      'th',
      'thead',
      'tr',
      'u',
      'ul',
    ],
    ALLOWED_ATTR: [
      'allow',
      'allowfullscreen',
      'alt',
      'class',
      'frameborder',
      'height',
      'href',
      'loading',
      'rel',
      'src',
      'style',
      'target',
      'title',
      'width',
    ],
    ADD_TAGS: ['iframe', 'style'],
    FORBID_TAGS: ['script', 'object', 'embed', 'svg', 'math'],
    ADD_ATTR: [
      'target',
      'allow',
      'allowfullscreen',
      'frameborder',
      'src',
      'width',
      'height',
      'class',
      'style',
      'loading',
    ],
  })
}
