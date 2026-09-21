'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { supabase } from '@/lib/supabase'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { MobileNavDrawer } from '@/components/admin/MobileNavDrawer'
import { AdminHeader } from '@/components/admin/AdminHeader'
import { useAdminNotifications } from '@/hooks/useAdminNotifications'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const { notifications, unreadByType, totalUnread, markRead, markAllRead } =
    useAdminNotifications(userId)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser-only value (localStorage) that isn't available during SSR
    setSidebarCollapsed(localStorage.getItem('admin_sidebar_collapsed') === 'true')
  }, [])

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('admin_sidebar_collapsed', String(next))
      return next
    })
  }

  // ─── CHECK IF ON LOGIN PAGE (MORE STRICT) ───
  const isLoginPage = pathname === '/admin/login' || pathname?.endsWith('/login')
  const isAuthPage = pathname?.includes('/auth/') || pathname?.includes('/login')

  useEffect(() => {
    if (isAuthPage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- login/auth pages skip the session check, same pattern as every other admin CRUD page
      setCheckingAuth(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/admin/login')
        return
      }
      setUserEmail(session.user.email ?? null)
      setUserId(session.user.id)
      setCheckingAuth(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace('/admin/login')
        return
      }
      setUserEmail(session.user.email ?? null)
      setUserId(session.user.id)
    })

    return () => subscription.unsubscribe()
  }, [isAuthPage, router])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('admin_logged_in')
    window.location.href = '/admin/login'
  }

  return (
    <div className="min-h-screen bg-background -mt-16 lg:-mt-20">
      <Toaster position="top-center" richColors />

      {isLoginPage || isAuthPage ? (
        <main className="min-h-screen">{children}</main>
      ) : checkingAuth ? (
        // ─── STILL VERIFYING SESSION: RENDER NOTHING (AVOID FLASH OF PROTECTED CONTENT) ───
        <div className="min-h-screen" />
      ) : (
        <div className="min-h-screen">
          <AdminSidebar
            pathname={pathname || ''}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapsed}
            onLogout={handleLogout}
            unreadByType={unreadByType}
          />
          <MobileNavDrawer
            open={mobileNavOpen}
            onClose={() => setMobileNavOpen(false)}
            pathname={pathname || ''}
            onLogout={handleLogout}
            unreadByType={unreadByType}
          />

          <div
            className={`flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 ${sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}
          >
            <AdminHeader
              onMenuClick={() => setMobileNavOpen(true)}
              userEmail={userEmail}
              onLogout={handleLogout}
              notifications={notifications}
              totalUnread={totalUnread}
              onMarkNotificationRead={markRead}
              onMarkAllNotificationsRead={markAllRead}
            />
            <main className="min-w-0 flex-1">
              <div className="p-4 sm:p-5 lg:p-6 xl:p-8">{children}</div>
            </main>
          </div>
        </div>
      )}
    </div>
  )
}
