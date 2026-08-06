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
  created_at: string
  updated_at: string
}

// A post whose scheduled publish date hasn't arrived yet is still
// `status: 'published'` in the DB (see AGENTS.md-adjacent note in data.ts) —
// this flag is computed client/admin-side from `published_at` vs now, never stored.
export interface BlogPostWithComputedStatus extends BlogPost {
  isScheduled: boolean
}
