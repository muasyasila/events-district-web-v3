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
      className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur-sm sm:px-6"
      style={{ borderColor: gold.colors.border }}
    >
      <button
        onClick={onMenuClick}
        className="-ml-2 rounded-full p-2 transition-colors hover:bg-foreground/5 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={18} className="text-foreground/60" />
      </button>

      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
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
          <span className="hidden max-w-[160px] truncate text-[11px] uppercase tracking-[0.14em] text-foreground/40 sm:inline">
            {userEmail}
          </span>
        )}

        <button
          onClick={onLogout}
          className="rounded-full p-2 text-foreground/50 transition-colors hover:bg-foreground/5 hover:text-foreground"
          aria-label="Logout"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  )
}
