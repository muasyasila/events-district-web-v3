// src/app/admin/blog/_components/TagPicker.tsx
// Client Component — the post editor's tag input. Lets an admin either pick
// from tags already registered in `blog_tags` or type a brand-new one; a
// new tag becomes a normal pill immediately and gets written to `blog_tags`
// when the post is saved (see registerNewTags() in [id]/page.tsx), so it's
// available to pick from on the next post too. Direct-to-Supabase read here,
// matching the existing admin-CRUD-with-RLS pattern (AGENTS.md Invariant #1)
// — this is a feature-local admin aid, not public-site data.

'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'

interface TagPickerProps {
  value: string[]
  onChange: (tags: string[]) => void
}

export function TagPicker({ value, onChange }: TagPickerProps) {
  const gold = useGold()
  const [allTags, setAllTags] = useState<string[]>([])
  const [inputValue, setInputValue] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function loadTags() {
      const { data, error } = await supabase.from('blog_tags').select('name').order('name')
      if (!error && data) setAllTags(data.map((row) => row.name as string))
    }
    loadTags()
  }, [])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function addTag(raw: string) {
    const tag = raw.trim()
    if (!tag) return
    if (value.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setInputValue('')
      return
    }
    // Reuse an existing tag's exact casing when this matches one
    // case-insensitively, so "Weddings" and "weddings" don't both end up as
    // separate registry entries.
    const existing = allTags.find((t) => t.toLowerCase() === tag.toLowerCase())
    onChange([...value, existing ?? tag])
    setInputValue('')
    setShowSuggestions(false)
  }

  function removeTag(tag: string) {
    onChange(value.filter((t) => t !== tag))
  }

  const query = inputValue.trim().toLowerCase()
  const suggestions = allTags
    .filter((t) => !value.some((v) => v.toLowerCase() === t.toLowerCase()))
    .filter((t) => t.toLowerCase().includes(query))
    .slice(0, 8)
  const isNewTag =
    query.length > 0 &&
    !allTags.some((t) => t.toLowerCase() === query) &&
    !value.some((t) => t.toLowerCase() === query)

  return (
    <div ref={containerRef} className="relative">
      <div
        className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg border p-2"
        style={{ borderColor: gold.colors.border }}
        onClick={() => setShowSuggestions(true)}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wider"
            style={{ background: gold.colors.glow, color: gold.colors.light }}
          >
            {tag}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                removeTag(tag)
              }}
              aria-label={`Remove ${tag}`}
            >
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value)
            setShowSuggestions(true)
          }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              addTag(inputValue)
            } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
              removeTag(value[value.length - 1])
            }
          }}
          placeholder={value.length === 0 ? 'Select or type a tag, then Enter' : ''}
          className="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm text-foreground focus:outline-none"
        />
      </div>

      {showSuggestions && (suggestions.length > 0 || isNewTag) && (
        <div
          className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border bg-background shadow-lg"
          style={{ borderColor: gold.colors.border }}
        >
          {suggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTag(tag)}
              className="block w-full px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-foreground/5"
            >
              {tag}
            </button>
          ))}
          {isNewTag && (
            <button
              type="button"
              onClick={() => addTag(inputValue)}
              className="block w-full border-t px-3 py-2 text-left text-sm text-foreground/70 transition-colors hover:bg-foreground/5"
              style={{ borderColor: gold.colors.border }}
            >
              + Create new tag &ldquo;{inputValue.trim()}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  )
}
