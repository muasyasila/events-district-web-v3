'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { AdminNotification, NotificationType } from '@/types/notifications'

interface UseAdminNotificationsResult {
  notifications: AdminNotification[]
  unreadByType: Partial<Record<NotificationType, number>>
  totalUnread: number
  loading: boolean
  markRead: (id: number) => Promise<void>
  markAllRead: () => Promise<void>
  refresh: () => void
}

// Read state is tracked per-admin (notification_reads), not on the
// notification itself - one admin opening a notification must not hide it
// for any other admin.
export function useAdminNotifications(adminId: string | null): UseAdminNotificationsResult {
  const [rows, setRows] = useState<Omit<AdminNotification, 'read'>[]>([])
  const [readIds, setReadIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!adminId) return
    setLoading(true)

    const [{ data: notifRows, error: notifError }, { data: readRows, error: readError }] =
      await Promise.all([
        supabase
          .from('notifications')
          .select('id, type, reference_id, title, summary, created_at')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase.from('notification_reads').select('notification_id').eq('admin_id', adminId),
      ])

    if (notifError) {
      console.error('[Notifications] Failed to load notifications:', notifError)
    }
    if (readError) {
      console.error('[Notifications] Failed to load read state:', readError)
    }

    setRows((notifRows as Omit<AdminNotification, 'read'>[]) || [])
    setReadIds(new Set((readRows || []).map((r) => r.notification_id as number)))
    setLoading(false)
  }, [adminId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount, same pattern as every other admin CRUD page
    load()
  }, [load])

  const markRead = useCallback(
    async (id: number) => {
      if (!adminId || readIds.has(id)) return
      setReadIds((prev) => new Set(prev).add(id))

      const { error } = await supabase
        .from('notification_reads')
        .upsert(
          { notification_id: id, admin_id: adminId },
          { onConflict: 'notification_id,admin_id' }
        )

      if (error) {
        console.error('[Notifications] Failed to mark read:', error)
      }
    },
    [adminId, readIds]
  )

  const markAllRead = useCallback(async () => {
    if (!adminId) return
    const unreadIds = rows.map((n) => n.id).filter((id) => !readIds.has(id))
    if (unreadIds.length === 0) return

    setReadIds((prev) => new Set([...prev, ...unreadIds]))

    const { error } = await supabase.from('notification_reads').upsert(
      unreadIds.map((id) => ({ notification_id: id, admin_id: adminId })),
      { onConflict: 'notification_id,admin_id' }
    )

    if (error) {
      console.error('[Notifications] Failed to mark all read:', error)
    }
  }, [adminId, rows, readIds])

  const unreadByType: Partial<Record<NotificationType, number>> = {}
  let totalUnread = 0
  for (const row of rows) {
    if (!readIds.has(row.id)) {
      unreadByType[row.type] = (unreadByType[row.type] || 0) + 1
      totalUnread += 1
    }
  }

  const notifications: AdminNotification[] = rows.map((row) => ({
    ...row,
    read: readIds.has(row.id),
  }))

  return { notifications, unreadByType, totalUnread, loading, markRead, markAllRead, refresh: load }
}
