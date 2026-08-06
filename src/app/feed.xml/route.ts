// src/app/feed.xml/route.ts
// RSS 2.0 feed for the public blog. Data via `getBlogPosts()` (src/lib/data.ts).

import { getBlogPosts } from '@/lib/data'
import { stripHtml } from '@/lib/blogUtils'
import type { BlogPost } from '@/types/blog'

// Matches the host already used in public/sitemap.xml's URL list / this
// feature's sitemap.ts — see the note in blog/[slug]/page.tsx about the
// pre-existing www/non-www split across this codebase's SEO surfaces.
const SITE_URL = 'https://eventsdistrict.co.ke'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildItem(post: BlogPost): string {
  const url = `${SITE_URL}/blog/${post.slug}`
  const description = post.excerpt || stripHtml(post.content).slice(0, 300)
  const pubDate = new Date(post.published_at || post.created_at).toUTCString()

  return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <description>${escapeXml(description)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`
}

export async function GET() {
  let posts: BlogPost[] = []
  try {
    posts = await getBlogPosts()
  } catch (error) {
    console.error('[feed.xml] Failed to load blog posts:', error)
  }

  const items = posts.map(buildItem).join('')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Events District Journal</title>
    <link>${SITE_URL}/blog</link>
    <description>Event design inspiration, planning guides, and behind-the-scenes stories from Events District, Nairobi&apos;s premium event design studio.</description>
    <language>en-KE</language>${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  })
}
