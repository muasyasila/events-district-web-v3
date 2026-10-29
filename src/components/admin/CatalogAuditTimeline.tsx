'use client'

import { History, LoaderCircle } from 'lucide-react'
import {
  type CatalogAuditEntry,
  describeCatalogAuditEntry,
  formatNairobiDateTime,
} from '@/lib/catalogAuditHistory'

interface CatalogAuditTimelineProps {
  entries: CatalogAuditEntry[]
  loading: boolean
  itemNames?: ReadonlyMap<number, string>
}

export function CatalogAuditTimeline({ entries, loading, itemNames }: CatalogAuditTimelineProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-xs text-foreground/50">
        <LoaderCircle size={14} className="animate-spin" />
        Loading change history...
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {entries.length === 0 ? (
        <p className="py-2 text-xs text-foreground/45">No recorded changes are available.</p>
      ) : (
        entries.map((entry) => (
          <article
            key={entry.id}
            className="rounded-lg border p-3"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="flex items-center gap-1.5 text-xs font-medium capitalize text-foreground/80">
                <History size={13} className="text-foreground/45" />
                {entry.action}
                {entry.resource_type === 'package_items' ? ' package item' : ''}
                {entry.resource_type === 'items' && itemNames ? ' catalog item' : ''}
              </p>
              <time
                dateTime={entry.created_at}
                className="text-[10px] text-foreground/45"
                title="Africa/Nairobi time"
              >
                {formatNairobiDateTime(entry.created_at)} EAT
              </time>
            </div>
            <ul className="mt-2 space-y-1 text-[11px] leading-5 text-foreground/60">
              {describeCatalogAuditEntry(entry, itemNames).map((change, index) => (
                <li key={`${entry.id}-${index}`} className="break-words">
                  {change}
                </li>
              ))}
            </ul>
            {entry.actor_email && (
              <p className="mt-2 text-[10px] text-foreground/40">By {entry.actor_email}</p>
            )}
          </article>
        ))
      )}
    </div>
  )
}
