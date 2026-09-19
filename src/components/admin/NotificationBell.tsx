'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, CheckCheck } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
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
  const { confirm, dialog } = useConfirm()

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

  const handleClearAll = async () => {
    const confirmed = await confirm({
      title: 'Clear notifications?',
      description: 'This will mark all current notifications as read for your account.',
      confirmLabel: 'Clear all',
      variant: 'danger',
    })
    if (confirmed) onMarkAllRead()
  }

  const unreadNotifications = notifications.filter((notification) => !notification.read)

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
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border bg-background/95 shadow-[0_20px_40px_rgba(0,0,0,0.12)] backdrop-blur-sm"
          style={{ borderColor: gold.colors.border }}
        >
          <div
            className="flex items-center justify-between border-b px-4 py-3"
            style={{ borderColor: gold.colors.border }}
          >
            <span className="text-sm font-medium text-foreground">Notifications</span>
            {unreadNotifications.length > 0 && (
              <button
                onClick={() => void handleClearAll()}
                className="flex items-center gap-1 text-xs text-foreground/50 transition-colors hover:text-foreground"
                aria-label="Clear all notifications"
                title="Clear all notifications"
              >
                <CheckCheck size={12} />
                Clear all
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-x-hidden overflow-y-auto">
            {unreadNotifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-foreground/40">No activity yet</p>
            ) : (
              unreadNotifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleSelect(n)}
                  className="block w-full min-w-0 border-b px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-foreground/5"
                  style={{ borderColor: gold.colors.border }}
                  title={[n.title, n.summary].filter(Boolean).join(' - ')}
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-normal break-words text-sm text-foreground">
                        {n.title}
                      </p>
                      {n.summary && (
                        <p className="whitespace-normal break-words text-xs text-foreground/50">
                          {n.summary}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-foreground/30">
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
      {dialog}
    </div>
  )
}
