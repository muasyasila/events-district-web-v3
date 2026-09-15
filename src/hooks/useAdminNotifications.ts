'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { AdminNotification, NotificationId, NotificationType } from '@/types/notifications'

interface UseAdminNotificationsResult {
  notifications: AdminNotification[]
  unreadByType: Partial<Record<NotificationType, number>>
  totalUnread: number
  loading: boolean
  markRead: (id: NotificationId) => Promise<void>
  markAllRead: () => Promise<void>
  refresh: () => void
}

type Row = Record<string, unknown>
type FeedRow = Omit<AdminNotification, 'read' | 'source'>

const LOCAL_READ_KEY = 'events-district-admin-activity-read'
const WINDOW_MS = 90 * 24 * 60 * 60 * 1000

function rows(value: unknown): Row[] {
  return Array.isArray(value)
    ? value.filter((item): item is Row => typeof item === 'object' && item !== null)
    : []
}

function text(row: Row, key: string) {
  const value = row[key]
  return typeof value === 'string' && value.trim() ? value : null
}

function id(row: Row) {
  return typeof row.id === 'string' || typeof row.id === 'number' ? String(row.id) : null
}

function date(row: Row) {
  return text(row, 'created_at') || text(row, 'updated_at')
}

function recent(row: Row) {
  const value = date(row)
  return value !== null && Date.now() - new Date(value).getTime() <= WINDOW_MS
}

function clientName(row: Row) {
  return text(row, 'customer_name') || text(row, 'name') || 'Unnamed client'
}

function activity(
  type: NotificationType,
  row: Row,
  title: string,
  summary: string | null,
  referenceId = id(row)
): FeedRow | null {
  const createdAt = date(row)
  if (!referenceId || !createdAt) return null
  return {
    id: `activity:${type}:${referenceId}`,
    type,
    reference_id: referenceId,
    title,
    summary,
    created_at: createdAt,
  }
}

function buildActivity(groups: Row[][]) {
  const result: FeedRow[] = []
  const add = (item: FeedRow | null) => {
    if (item) result.push(item)
  }

  groups[0].forEach((row) => {
    if (recent(row) && row.status !== 'contacted') {
      add(
        activity(
          'quote',
          row,
          'New quote saved',
          `${clientName(row)} · KES ${Number(row.total_price || 0).toLocaleString()}`
        )
      )
    }
  })
  groups[1].forEach((row) => {
    if (recent(row) && !['contacted', 'completed', 'cancelled'].includes(String(row.status))) {
      add(activity('custom_quote', row, 'Custom quote request', clientName(row)))
    }
  })
  groups[2].forEach((row) => {
    if (recent(row) && !['contacted', 'resolved', 'closed'].includes(String(row.status))) {
      add(activity('consultation', row, 'New consultation request', clientName(row)))
    }
  })
  groups[3].forEach((row) => {
    if (recent(row) && !['contacted', 'resolved', 'closed'].includes(String(row.status))) {
      add(activity('quote_request', row, 'Quote request needs attention', clientName(row)))
    }
  })
  groups[4].forEach((row) => {
    if (recent(row) && String(row.status || 'new') === 'new') {
      add(activity('feedback', row, 'New customer feedback', text(row, 'category')))
    }
  })
  groups[5].forEach((row) => {
    if (recent(row) && !['completed', 'cancelled'].includes(String(row.status))) {
      add(
        activity(
          'booking',
          row,
          'Booking needs attention',
          text(row, 'booking_reference') || clientName(row)
        )
      )
    }
  })
  groups[6].forEach((row) => {
    if (recent(row)) {
      add(
        activity(
          'booking_status',
          row,
          'Booking status changed',
          `${String(row.from_status || 'New')} -> ${String(row.to_status || 'Updated')}`,
          text(row, 'booking_id') || undefined
        )
      )
    }
  })
  groups[7].forEach((row) => {
    if (recent(row) && String(row.status || 'new') === 'new') {
      add(activity('incoming_email', row, 'New incoming email', text(row, 'subject')))
    }
  })
  groups[8].forEach((row) => {
    if (recent(row) && String(row.status) === 'failed') {
      add(activity('email_failure', row, 'Email delivery failed', text(row, 'customer_email')))
    }
  })
  groups[9].forEach((row) => {
    if (recent(row) && ['failed', 'scheduled'].includes(String(row.status))) {
      add(
        activity(
          'newsletter_campaign',
          row,
          'Newsletter campaign needs attention',
          text(row, 'subject') || String(row.status)
        )
      )
    }
  })
  return result
}

function getLocalReadIds(adminId: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(`${LOCAL_READ_KEY}:${adminId}`) || '[]')
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function saveLocalReadIds(adminId: string, ids: string[]) {
  localStorage.setItem(`${LOCAL_READ_KEY}:${adminId}`, JSON.stringify([...new Set(ids)]))
}

// The persisted feed remains canonical. Recent operational records supplement
// it so a missed producer cannot hide a lead, booking, or delivery problem.
export function useAdminNotifications(adminId: string | null): UseAdminNotificationsResult {
  const [feed, setFeed] = useState<FeedRow[]>([])
  const [readIds, setReadIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!adminId) return
    setLoading(true)
    const results = await Promise.all([
      supabase
        .from('notifications')
        .select('id, type, reference_id, title, summary, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('notification_reads').select('notification_id').eq('admin_id', adminId),
      supabase
        .from('quotes')
        .select('id, customer_name, total_price, status, created_at')
        .limit(100),
      supabase
        .from('custom_quote_requests')
        .select('id, customer_name, status, created_at')
        .limit(100),
      supabase.from('consultation_requests').select('id, name, status, created_at').limit(100),
      supabase
        .from('quote_requests')
        .select('id, name, customer_name, status, created_at')
        .limit(100),
      supabase.from('feedback_submissions').select('id, category, status, created_at').limit(100),
      supabase
        .from('bookings')
        .select('id, booking_reference, customer_name, status, created_at, updated_at')
        .limit(100),
      supabase
        .from('booking_status_history')
        .select('id, booking_id, from_status, to_status, created_at')
        .limit(100),
      supabase.from('incoming_emails').select('id, subject, status, created_at').limit(100),
      supabase.from('email_queue').select('id, customer_email, status, created_at').limit(100),
      supabase.from('newsletter_campaigns').select('id, subject, status, created_at').limit(100),
    ])
    if (results[0].error) console.error('[Notifications] Failed to load feed:', results[0].error)
    if (results[1].error)
      console.error('[Notifications] Failed to load read state:', results[1].error)

    const persisted = (results[0].data || []) as FeedRow[]
    const activityRows = buildActivity(results.slice(2).map((result) => rows(result.data)))
    const persistedKeys = new Set(persisted.map((row) => `${row.type}:${row.reference_id}`))
    const merged = [
      ...persisted,
      ...activityRows.filter((row) => !persistedKeys.has(`${row.type}:${row.reference_id}`)),
    ]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 100)

    setFeed(merged)
    setReadIds(
      new Set([
        ...(results[1].data || []).map((row) => String(row.notification_id)),
        ...getLocalReadIds(adminId),
      ])
    )
    setLoading(false)
  }, [adminId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount for admin activity
    refresh()
    const timer = window.setInterval(refresh, 60_000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const markRead = useCallback(
    async (notificationId: NotificationId) => {
      if (!adminId || readIds.has(String(notificationId))) return
      const key = String(notificationId)
      setReadIds((previous) => new Set(previous).add(key))
      if (typeof notificationId === 'string') {
        saveLocalReadIds(adminId, [...getLocalReadIds(adminId), key])
        return
      }
      const { error } = await supabase
        .from('notification_reads')
        .upsert(
          { notification_id: notificationId, admin_id: adminId },
          { onConflict: 'notification_id,admin_id' }
        )
      if (error) console.error('[Notifications] Failed to mark read:', error)
    },
    [adminId, readIds]
  )

  const markAllRead = useCallback(async () => {
    if (!adminId) return
    const unread = feed.filter((row) => !readIds.has(String(row.id)))
    if (unread.length === 0) return
    setReadIds((previous) => new Set([...previous, ...unread.map((row) => String(row.id))]))
    saveLocalReadIds(adminId, [
      ...getLocalReadIds(adminId),
      ...unread.map((row) => row.id).filter((id): id is string => typeof id === 'string'),
    ])
    const databaseIds = unread
      .map((row) => row.id)
      .filter((id): id is number => typeof id === 'number')
    if (databaseIds.length === 0) return
    const { error } = await supabase.from('notification_reads').upsert(
      databaseIds.map((id) => ({ notification_id: id, admin_id: adminId })),
      { onConflict: 'notification_id,admin_id' }
    )
    if (error) console.error('[Notifications] Failed to mark all read:', error)
  }, [adminId, feed, readIds])

  const unreadByType: Partial<Record<NotificationType, number>> = {}
  let totalUnread = 0
  for (const row of feed) {
    if (!readIds.has(String(row.id))) {
      unreadByType[row.type] = (unreadByType[row.type] || 0) + 1
      totalUnread += 1
    }
  }
  const notifications = feed.map((row) => ({
    ...row,
    read: readIds.has(String(row.id)),
    source: typeof row.id === 'number' ? ('database' as const) : ('activity' as const),
  }))

  return { notifications, unreadByType, totalUnread, loading, markRead, markAllRead, refresh }
}
