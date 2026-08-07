// src/components/blog/ReadingHistoryTracker.tsx
// Client Component — renders nothing, just records the current post into
// localStorage reading history on mount (see readingHistory.ts). Kept as its
// own tiny component rather than inline in the page so the Server Component
// page.tsx doesn't need a 'use client' boundary of its own.

'use client'

import { useEffect } from 'react'
import { recordRead, type ReadHistoryItem } from '@/lib/readingHistory'

export function ReadingHistoryTracker({ post }: { post: ReadHistoryItem }) {
  useEffect(() => {
    recordRead(post)
  }, [post])

  return null
}
