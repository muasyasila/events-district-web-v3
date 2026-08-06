// src/components/blog/TableOfContents.tsx
// Server Component — plain anchor links, no interactivity needed.
// Only rendered by the caller when there are 3+ headings.

import type { TocHeading } from '@/lib/blogUtils'

const gold = {
  light: 'var(--gold-light)',
  border: 'var(--gold-border)',
}

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
  if (headings.length < 3) return null

  return (
    <nav
      aria-label="Table of contents"
      className="rounded-2xl border p-5 md:p-6 mb-10"
      style={{ borderColor: gold.border }}
    >
      <p className="text-[10px] uppercase tracking-[0.3em] mb-3" style={{ color: gold.light }}>
        In This Article
      </p>
      <ul className="space-y-2">
        {headings.map((heading) => (
          <li key={heading.id} className={heading.level === 3 ? 'ml-4' : ''}>
            <a
              href={`#${heading.id}`}
              className="text-sm text-foreground/70 hover:text-foreground transition-colors"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
