'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, CheckCheck } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import {
  getNotificationRoute,
  type AdminNotification,
  type NotificationId,
} from '@/types/notifications'

interface NotificationBellProps {
  notifications: AdminNotification[]
  totalUnread: number
  onMarkRead: (id: NotificationId) => void
  onMarkAllRead: () => void
}

function timeAgo(value: string) {
  const ms = Date.now() - parseDbTimestamp(value).getTime()
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function NotificationBell({
  notifications,
  totalUnread,
  onMarkRead,
  onMarkAllRead,
}: NotificationBellProps) {
  const gold = useGold()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const handleSelect = (n: AdminNotification) => {
    if (!n.read) onMarkRead(n.id)
    setOpen(false)
    router.push(getNotificationRoute(n))
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-full hover:bg-foreground/5 transition-colors text-foreground/50 hover:text-foreground"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {totalUnread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-[3px] rounded-full bg-danger text-danger-foreground text-[10px] leading-[16px] text-center font-medium">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-background shadow-lg z-50 overflow-hidden"
          style={{ borderColor: gold.colors.border }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: gold.colors.border }}
          >
            <span className="text-sm font-medium text-foreground">Notifications</span>
            {totalUnread > 0 && (
              <button
                onClick={onMarkAllRead}
                className="flex items-center gap-1 text-xs text-foreground/50 hover:text-foreground transition-colors"
              >
                <CheckCheck size={12} />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-center text-foreground/40">No activity yet</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleSelect(n)}
                  className={`w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-foreground/5 transition-colors ${
                    n.read ? 'opacity-60' : ''
                  }`}
                  style={{ borderColor: gold.colors.border }}
                >
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-danger shrink-0" />
                    )}
                    <div className={n.read ? 'pl-3.5' : ''}>
                      <p className="text-sm text-foreground">{n.title}</p>
                      {n.summary && (
                        <p className="text-xs text-foreground/50 truncate">{n.summary}</p>
                      )}
                      <p className="text-[11px] text-foreground/30 mt-0.5">
                        {timeAgo(n.created_at)}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
