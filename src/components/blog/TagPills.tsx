// src/components/blog/TagPills.tsx
// Server Component - plain links so filtering is a real navigation
// (?tag=...) that a Server Component page can read via `searchParams`,
// per the spec (no client-side tag state).

import Link from 'next/link'

const gold = {
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

interface TagPillsProps {
  tags: string[]
  activeTag?: string
}

export function TagPills({ tags, activeTag }: TagPillsProps) {
  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2" role="navigation" aria-label="Filter by tag">
      <Link
        href="/blog"
        className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider transition-all ${
          !activeTag ? 'text-black' : 'text-foreground/50 border hover:bg-foreground/5'
        }`}
        style={!activeTag ? { background: gold.metallic } : { borderColor: gold.border }}
      >
        All Posts
      </Link>
      {tags.map((tag) => {
        const isActive = activeTag === tag
        return (
          <Link
            key={tag}
            href={`/blog?tag=${encodeURIComponent(tag)}`}
            className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider transition-all ${
              isActive ? 'text-black' : 'text-foreground/50 border hover:bg-foreground/5'
            }`}
            style={isActive ? { background: gold.metallic } : { borderColor: gold.border }}
          >
            {tag}
          </Link>
        )
      })}
    </div>
  )
}
