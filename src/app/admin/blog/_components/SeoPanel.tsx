'use client'

import { Image as ImageIcon } from 'lucide-react'
import { useGold } from '@/hooks/useGold'

interface SeoPanelProps {
  metaTitle: string
  metaDescription: string
  onMetaTitleChange: (value: string) => void
  onMetaDescriptionChange: (value: string) => void
  fallbackTitle: string
  fallbackDescription: string
  slug: string
  coverImageUrl: string
}

const TITLE_IDEAL_MIN = 50
const TITLE_IDEAL_MAX = 60
const DESCRIPTION_IDEAL_MIN = 150
const DESCRIPTION_IDEAL_MAX = 160

// Neutral until there's something to judge, green inside the ideal range,
// and a warning color once past the ideal max - per spec this never blocks
// saving, it's advisory only.
function countClass(length: number, idealMin: number, idealMax: number): string {
  if (length === 0) return 'text-foreground/30'
  if (length > idealMax) return 'text-danger'
  if (length >= idealMin) return 'text-green-500'
  return 'text-foreground/50'
}

// Google/social unfurl previews below are deliberately rendered as
// light/white cards regardless of the admin's own theme - same reasoning as
// the newsletter preview modal (CampaignEditorModal): they're mockups of a
// fixed external UI (Google's results page, a WhatsApp/Facebook/LinkedIn
// unfurl), not part of Events District's own design system.
const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke').replace(
  /\/$/,
  ''
)

export function SeoPanel({
  metaTitle,
  metaDescription,
  onMetaTitleChange,
  onMetaDescriptionChange,
  fallbackTitle,
  fallbackDescription,
  slug,
  coverImageUrl,
}: SeoPanelProps) {
  const gold = useGold()

  const displayTitle = metaTitle.trim() || fallbackTitle.trim() || 'Untitled post'
  const displayDescription =
    metaDescription.trim() || fallbackDescription.trim() || 'No description yet.'
  const displayUrl = `${SITE_URL}/blog/${slug || 'post-slug'}`
  const domain = SITE_URL.replace(/^https?:\/\//, '')

  return (
    <div
      className="min-w-0 max-w-full space-y-5 rounded-xl border p-4 sm:p-5"
      style={{ borderColor: gold.colors.border }}
    >
      <div>
        <h3 className="text-sm text-foreground mb-1">SEO</h3>
        <p className="text-[10px] text-foreground/40">
          Controls how this post appears in search results and when shared on social media. Leave
          blank to fall back to the title and excerpt.
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-foreground/50 block">Meta Title</label>
          <span
            className={`text-[10px] ${countClass(metaTitle.length, TITLE_IDEAL_MIN, TITLE_IDEAL_MAX)}`}
          >
            {metaTitle.length} / {TITLE_IDEAL_MAX}
          </span>
        </div>
        <input
          type="text"
          value={metaTitle}
          onChange={(e) => onMetaTitleChange(e.target.value)}
          placeholder={fallbackTitle || 'Post title'}
          className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-foreground/50 block">Meta Description</label>
          <span
            className={`text-[10px] ${countClass(metaDescription.length, DESCRIPTION_IDEAL_MIN, DESCRIPTION_IDEAL_MAX)}`}
          >
            {metaDescription.length} / {DESCRIPTION_IDEAL_MAX}
          </span>
        </div>
        <textarea
          value={metaDescription}
          onChange={(e) => onMetaDescriptionChange(e.target.value)}
          rows={3}
          placeholder={fallbackDescription || 'A short description for search engines'}
          className="w-full bg-transparent border rounded-lg p-3 text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
          style={{ borderColor: gold.colors.border }}
        />
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-2">
          Google Preview
        </p>
        <div className="rounded-lg border border-black/10 bg-white p-4">
          <p className="text-xs text-black/60 truncate">{displayUrl}</p>
          <p className="text-blue-700 text-lg leading-snug truncate mt-0.5">{displayTitle}</p>
          <p className="text-sm text-black/70 mt-0.5 line-clamp-2">{displayDescription}</p>
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-2">
          Social Card Preview
        </p>
        <div className="rounded-lg border border-black/10 bg-white overflow-hidden max-w-sm">
          <div className="aspect-[1.91/1] bg-black/5 flex items-center justify-center">
            {coverImageUrl ? (
              <img src={coverImageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={28} className="text-black/20" />
            )}
          </div>
          <div className="p-3">
            <p className="text-[10px] uppercase text-black/40">{domain}</p>
            <p className="text-sm font-medium text-black truncate">{displayTitle}</p>
            <p className="text-[11px] text-black/60 line-clamp-2 mt-0.5">{displayDescription}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
