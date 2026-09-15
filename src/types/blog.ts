// src/types/blog.ts

export type BlogPostStatus = 'draft' | 'published'

export interface BlogPost {
  id: number
  title: string
  slug: string
  excerpt: string | null
  content: string
  cover_image_url: string | null
  status: BlogPostStatus
  published_at: string | null
  author_name: string
  meta_title: string | null
  meta_description: string | null
  tags: string[]
  view_count: number
  is_pinned: boolean
  sort_order: number | null
  tldr: string | null
  // "Trending" (badges, sidebar/homepage widgets) is computed off this, not
  // the lifetime `view_count` - see increment_blog_post_view() in
  // add-blog-recommendations-and-metadata.sql, which resets it whenever a
  // view lands in a new calendar month.
  monthly_view_count: number
  monthly_view_month: string | null
  // null = use `title` as the alt text (today's behavior); set only when an
  // editor has written custom alt text via the admin's toggle.
  cover_image_alt: string | null
  // Only populated for a guest writer (the admin's "Other" option) - the
  // known team members in src/lib/blogAuthors.ts resolve their role/photo
  // from code, not from these columns.
  author_role: string | null
  author_photo_url: string | null
  // Both null = automatic (tag-based routing via getRelevantQuoteCta); both
  // set together when an editor picks a manual end-of-post CTA.
  cta_label: string | null
  cta_href: string | null
  created_at: string
  updated_at: string
}

// A post whose scheduled publish date hasn't arrived yet is still
// `status: 'published'` in the DB (see AGENTS.md-adjacent note in data.ts) -
// this flag is computed client/admin-side from `published_at` vs now, never stored.
export interface BlogPostWithComputedStatus extends BlogPost {
  isScheduled: boolean
}
