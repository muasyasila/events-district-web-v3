'use client'

// src/components/blog/CopyLinkButton.tsx
// Client Component — the one share-row control that needs `navigator.clipboard`.

import { useState } from 'react'
import { Check, Link2 } from 'lucide-react'

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API can fail (permissions, insecure context) — fail silently
      // rather than throwing in front of the visitor.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy link to this article"
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border transition-colors hover:bg-foreground/5"
      style={{ borderColor: 'var(--gold-border)' }}
    >
      {copied ? <Check size={12} /> : <Link2 size={12} />}
      {copied ? 'Copied' : 'Copy Link'}
    </button>
  )
}
