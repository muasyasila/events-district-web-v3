// src/app/admin/blog/_components/types.ts
// Feature-local form/view types for the admin Blog screens - colocated here
// rather than in src/types/blog.ts, matching this codebase's convention of
// keeping route-specific shapes next to the route that uses them (see
// src/app/admin/items/_components/types.ts).

import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { BlogPost } from '@/types/blog'

export interface BlogFormState {
  title: string
  slug: string
  excerpt: string
  content: string
  cover_image_url: string
  cover_image_alt: string // '' = automatic (falls back to title); non-empty = custom
  author_name: string
  author_role: string // only used/persisted when author_name is a guest writer (not in KNOWN_WRITERS)
  author_photo_url: string // ditto
  tags: string[]
  meta_title: string
  meta_description: string
  tldr: string // newline-separated bullets; rendered as a "Key Takeaways" callout on the post page
  ctaMode: 'automatic' | 'manual'
  cta_label: string // only used/persisted when ctaMode === 'manual'
  cta_href: string // ditto
}

export const EMPTY_BLOG_FORM: BlogFormState = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  cover_image_url: '',
  cover_image_alt: '',
  author_name: 'Events District Team',
  author_role: '',
  author_photo_url: '',
  tags: [],
  meta_title: '',
  meta_description: '',
  tldr: '',
  ctaMode: 'automatic',
  cta_label: '',
  cta_href: '',
}

// A post can be `status: 'published'` in the DB with a `published_at` that
// hasn't arrived yet - the public queries (getBlogPosts/getBlogPostBySlug in
// src/lib/data.ts) already exclude those via `.lte('published_at', now)`, so
// nothing marks them "scheduled" at the DB layer. This computes that flag
// for the admin list/edit views only (never persisted) - mirrors
// BlogPostWithComputedStatus in src/types/blog.ts.
export function computeIsScheduled(post: Pick<BlogPost, 'status' | 'published_at'>): boolean {
  if (post.status !== 'published' || !post.published_at) return false
  return parseDbTimestamp(post.published_at).getTime() > Date.now()
}
