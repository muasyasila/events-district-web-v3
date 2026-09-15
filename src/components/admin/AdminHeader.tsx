'use client'

import { LogOut, Menu } from 'lucide-react'
import { Breadcrumbs } from './Breadcrumbs'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { NotificationBell } from './NotificationBell'
import { useGold } from '@/hooks/useGold'
import type { AdminNotification, NotificationId } from '@/types/notifications'

interface AdminHeaderProps {
  onMenuClick: () => void
  userEmail: string | null
  onLogout: () => void
  notifications: AdminNotification[]
  totalUnread: number
  onMarkNotificationRead: (id: NotificationId) => void
  onMarkAllNotificationsRead: () => void
}

export function AdminHeader({
  onMenuClick,
  userEmail,
  onLogout,
  notifications,
  totalUnread,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: AdminHeaderProps) {
  const gold = useGold()

  return (
    <header
      className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/80 backdrop-blur-sm px-4 sm:px-6 py-3"
      style={{ borderColor: gold.colors.border }}
    >
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-2 rounded-full hover:bg-foreground/5 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={18} className="text-foreground/60" />
      </button>

      <Breadcrumbs />

      <div className="flex-1" />

      <NotificationBell
        notifications={notifications}
        totalUnread={totalUnread}
        onMarkRead={onMarkNotificationRead}
        onMarkAllRead={onMarkAllNotificationsRead}
      />

      <ThemeToggle
        className="text-foreground/50 hover:text-foreground hover:bg-foreground/5"
        iconClassName="text-foreground/60"
      />

      {userEmail && (
        <span className="hidden sm:inline text-xs text-foreground/40 max-w-[160px] truncate">
          {userEmail}
        </span>
      )}

      <button
        onClick={onLogout}
        className="p-2 rounded-full hover:bg-foreground/5 transition-colors text-foreground/50 hover:text-foreground"
        aria-label="Logout"
      >
        <LogOut size={16} />
      </button>
    </header>
  )
}
