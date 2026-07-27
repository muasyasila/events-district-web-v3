'use client'

import Link from 'next/link'
import { LogOut, Package } from 'lucide-react'
import { adminNavItems } from '@/lib/adminNav'
import { useGold } from '@/hooks/useGold'

interface AdminSidebarNavProps {
  pathname: string
  collapsed?: boolean
  onNavigate?: () => void
  onLogout: () => void
}

export function AdminSidebarNav({ pathname, collapsed = false, onNavigate, onLogout }: AdminSidebarNavProps) {
  const gold = useGold()

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4">
        <div className={`flex items-center gap-2 mb-6 ${collapsed ? 'justify-center' : 'px-2'}`}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={gold.getMetallicStyle()}
          >
            <Package size={14} className="text-black" />
          </div>
          {!collapsed && <span className="text-sm font-light text-foreground">Admin Panel</span>}
        </div>

        <nav className="space-y-1">
          {adminNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={`flex items-center rounded-lg text-sm transition-all ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
                } ${
                  isActive
                    ? 'text-foreground'
                    : 'text-foreground/50 hover:text-foreground hover:bg-foreground/5'
                }`}
                style={
                  isActive
                    ? {
                        background: gold.colors.glow,
                        borderLeft: collapsed ? undefined : `2px solid ${gold.colors.light}`,
                      }
                    : undefined
                }
              >
                <Icon size={16} className="shrink-0" />
                {!collapsed && item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="p-4 border-t" style={{ borderColor: gold.colors.border }}>
        <button
          onClick={onLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex items-center rounded-lg text-sm text-foreground/50 hover:text-foreground hover:bg-foreground/5 w-full transition-all ${
            collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
          }`}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  )
}
