// src/app/admin/blog/_components/types.ts
// Feature-local form/view types for the admin Blog screens — colocated here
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
  author_name: string
  tagsInput: string // comma-separated raw input; split into BlogPost['tags'] on save
  meta_title: string
  meta_description: string
}

export const EMPTY_BLOG_FORM: BlogFormState = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  cover_image_url: '',
  author_name: '',
  tagsInput: '',
  meta_title: '',
  meta_description: '',
}

// A post can be `status: 'published'` in the DB with a `published_at` that
// hasn't arrived yet — the public queries (getBlogPosts/getBlogPostBySlug in
// src/lib/data.ts) already exclude those via `.lte('published_at', now)`, so
// nothing marks them "scheduled" at the DB layer. This computes that flag
// for the admin list/edit views only (never persisted) — mirrors
// BlogPostWithComputedStatus in src/types/blog.ts.
export function computeIsScheduled(post: Pick<BlogPost, 'status' | 'published_at'>): boolean {
  if (post.status !== 'published' || !post.published_at) return false
  return parseDbTimestamp(post.published_at).getTime() > Date.now()
}
