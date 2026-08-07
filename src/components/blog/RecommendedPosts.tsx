// src/components/blog/RecommendedPosts.tsx
// Client Component — the post page sidebar's "Recommended" widget. Unlike
// Latest/Trending (site-wide, the same for every visitor), this is
// personalized: it reads this browser's own reading history
// (readingHistory.ts) and picks posts matching the visitor's recent
// interests, never repeating something they've already read, and
// introducing a fresh topic once their known interests run out — see
// getPersonalizedRecommendations(). A first-time visitor with no history yet
// falls back to the existing tag-overlap-with-this-post suggestion
// (computed server-side, passed in as `fallbackPosts`), so the widget is
// never empty on a first visit.

'use client'

import { useEffect, useState } from 'react'
import { BookmarkCheck } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { getPersonalizedRecommendations } from '@/lib/readingHistory'
import { SidebarPostList } from './SidebarPostList'

interface RecommendedPostsProps {
  currentPostId: number
  allPosts: BlogPost[]
  fallbackPosts: BlogPost[]
}

export function RecommendedPosts({
  currentPostId,
  allPosts,
  fallbackPosts,
}: RecommendedPostsProps) {
  // Starts as `fallbackPosts` (not null/empty) so the server-rendered HTML
  // and the first client paint agree exactly — no hydration mismatch — and
  // the widget never flashes empty while the post-mount localStorage read
  // resolves. Personalized picks (if any) replace it right after mount.
  const [posts, setPosts] = useState<BlogPost[]>(fallbackPosts)

  useEffect(() => {
    const personalized = getPersonalizedRecommendations(allPosts, currentPostId, 3)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser-only value (localStorage) that isn't available during SSR
    setPosts(personalized.length > 0 ? personalized : fallbackPosts)
  }, [allPosts, currentPostId, fallbackPosts])

  return <SidebarPostList label="Recommended" icon={BookmarkCheck} posts={posts} />
}
