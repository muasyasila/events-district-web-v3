'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LogOut, Package, Pin, PinOff } from 'lucide-react'
import {
  adminNavSections,
  ADMIN_NAV_PIN_CHANGE_EVENT,
  clearPinnedAdminNavItems,
  getPinnedAdminNavItems,
  isPinnedAdminNavItem,
  togglePinnedAdminNavItem,
} from '@/lib/adminNav'
import { useGold } from '@/hooks/useGold'
import { NAV_HREF_NOTIFICATION_TYPES, type NotificationType } from '@/types/notifications'

interface AdminSidebarNavProps {
  pathname: string
  collapsed?: boolean
  onNavigate?: () => void
  onLogout: () => void
  unreadByType?: Partial<Record<NotificationType, number>>
}

export function AdminSidebarNav({
  pathname,
  collapsed = false,
  onNavigate,
  onLogout,
  unreadByType,
}: AdminSidebarNavProps) {
  const gold = useGold()
  const [pinnedItems, setPinnedItems] = useState<ReturnType<typeof getPinnedAdminNavItems>>(() =>
    getPinnedAdminNavItems()
  )

  useEffect(() => {
    const handlePinChange = () => setPinnedItems(getPinnedAdminNavItems())
    window.addEventListener(ADMIN_NAV_PIN_CHANGE_EVENT, handlePinChange)

    return () => window.removeEventListener(ADMIN_NAV_PIN_CHANGE_EVENT, handlePinChange)
  }, [])

  const handleTogglePinned = (href: string) => {
    setPinnedItems(togglePinnedAdminNavItem(href))
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-3">
        <div className={`mb-5 flex items-center gap-2 ${collapsed ? 'justify-center' : 'px-2'}`}>
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform duration-200 hover:scale-105"
            style={gold.getMetallicStyle()}
          >
            <Package size={14} className="text-black" />
          </div>
          {!collapsed && (
            <span className="text-sm font-light tracking-[0.12em] text-foreground/80 uppercase">
              Admin Panel
            </span>
          )}
        </div>

        <nav className="space-y-3.5">
          {!collapsed && pinnedItems.length > 0 && (
            <div
              className="rounded-xl border bg-foreground/[0.015] p-2.5"
              style={{ borderColor: gold.colors.border }}
            >
              <div className="mb-2 flex items-center justify-between px-1 text-[9px] font-medium uppercase tracking-[0.24em] text-foreground/40">
                <div className="flex items-center gap-1.5">
                  <Pin size={10} />
                  <span>Pinned</span>
                </div>
                <button
                  type="button"
                  onClick={clearPinnedAdminNavItems}
                  className="rounded px-1.5 py-1 text-[8px] tracking-[0.16em] transition-colors hover:bg-foreground/5 hover:text-foreground/70"
                  aria-label="Clear all pinned shortcuts"
                  title="Clear all pinned shortcuts"
                >
                  Clear
                </button>
              </div>

              <div className="space-y-1">
                {pinnedItems.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  const notificationTypes = NAV_HREF_NOTIFICATION_TYPES[item.href] || []
                  const hasUnread = notificationTypes.some(
                    (type) => (unreadByType?.[type] || 0) > 0
                  )

                  return (
                    <div key={item.href} className="group flex items-center gap-1.5">
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className={`relative flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-all duration-200 ${
                          isActive
                            ? 'text-foreground'
                            : 'text-foreground/50 hover:text-foreground hover:bg-foreground/5 hover:translate-x-0.5'
                        }`}
                        style={
                          isActive
                            ? {
                                background:
                                  'linear-gradient(90deg, rgba(212,175,55,0.08), transparent)',
                                borderLeft: `2px solid ${gold.colors.light}`,
                                boxShadow: 'inset 1px 0 0 rgba(212,175,55,0.18)',
                              }
                            : undefined
                        }
                      >
                        <span className="relative shrink-0">
                          <Icon size={15} />
                          {hasUnread && (
                            <span
                              className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-red-500"
                              aria-label="Unread activity"
                            />
                          )}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleTogglePinned(item.href)}
                        className="rounded-md p-1 text-foreground/30 transition-colors hover:bg-foreground/5 hover:text-foreground/70"
                        aria-label={`Unpin ${item.label}`}
                        title={`Unpin ${item.label}`}
                      >
                        <PinOff size={12} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {adminNavSections
            .filter((section) => section.label !== 'Pinned shortcuts')
            .map((section) => (
              <div key={section.label} className="space-y-1.5">
                {!collapsed && (
                  <div className="px-2 pb-1 text-[9px] font-medium uppercase tracking-[0.24em] text-foreground/40">
                    {section.label}
                  </div>
                )}

                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href
                    const notificationTypes = NAV_HREF_NOTIFICATION_TYPES[item.href] || []
                    const hasUnread = notificationTypes.some(
                      (type) => (unreadByType?.[type] || 0) > 0
                    )

                    const isItemPinned = isPinnedAdminNavItem(item.href)

                    return (
                      <div key={item.href} className="group flex items-center gap-1.5">
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          title={collapsed ? item.label : undefined}
                          className={`relative flex min-w-0 flex-1 items-center rounded-lg text-sm transition-all duration-200 ${
                            collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
                          } ${
                            isActive
                              ? 'text-foreground'
                              : 'text-foreground/50 hover:text-foreground hover:bg-foreground/5 hover:translate-x-0.5'
                          }`}
                          style={
                            isActive
                              ? {
                                  background: 'transparent',
                                  borderLeft: collapsed
                                    ? undefined
                                    : `2px solid ${gold.colors.light}`,
                                  boxShadow: collapsed
                                    ? undefined
                                    : 'inset 1px 0 0 rgba(212,175,55,0.12)',
                                }
                              : undefined
                          }
                        >
                          <span className="relative shrink-0">
                            <Icon size={15} />
                            {hasUnread && (
                              <span
                                className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-red-500"
                                aria-label="Unread activity"
                              />
                            )}
                          </span>
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>

                        {!collapsed && (
                          <button
                            type="button"
                            onClick={() => handleTogglePinned(item.href)}
                            className={`rounded-md p-1 text-foreground/30 transition-colors hover:bg-foreground/5 hover:text-foreground/70 ${
                              isItemPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                            aria-label={isItemPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
                            title={isItemPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
                          >
                            {isItemPinned ? <PinOff size={12} /> : <Pin size={12} />}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
        </nav>
      </div>

      <div className="border-t p-3" style={{ borderColor: gold.colors.border }}>
        <button
          onClick={onLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center rounded-lg text-sm text-foreground/50 transition-all hover:text-foreground hover:bg-foreground/5 ${
            collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  )
}
