'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AdminSidebarNav } from './AdminSidebarNav'
import { useGold } from '@/hooks/useGold'
import type { NotificationType } from '@/types/notifications'

interface AdminSidebarProps {
  pathname: string
  collapsed: boolean
  onToggleCollapse: () => void
  onLogout: () => void
  unreadByType?: Partial<Record<NotificationType, number>>
}

export const SIDEBAR_WIDTH_EXPANDED = 256
export const SIDEBAR_WIDTH_COLLAPSED = 76

export function AdminSidebar({
  pathname,
  collapsed,
  onToggleCollapse,
  onLogout,
  unreadByType,
}: AdminSidebarProps) {
  const gold = useGold()

  return (
    <aside
      className={`hidden lg:flex lg:flex-col fixed left-0 top-0 h-full border-r bg-background z-40 transition-[width] duration-200 ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
      style={{ borderColor: gold.colors.border }}
    >
      <AdminSidebarNav
        pathname={pathname}
        collapsed={collapsed}
        onLogout={onLogout}
        unreadByType={unreadByType}
      />

      <button
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute -right-3 top-8 w-6 h-6 rounded-full border flex items-center justify-center bg-background hover:bg-foreground/5 transition-colors"
        style={{ borderColor: gold.colors.border }}
      >
        {collapsed ? (
          <ChevronRight size={12} className="text-foreground/50" />
        ) : (
          <ChevronLeft size={12} className="text-foreground/50" />
        )}
      </button>
    </aside>
  )
}
