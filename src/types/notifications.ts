export type NotificationType =
  'quote' | 'custom_quote' | 'consultation' | 'newsletter_subscriber' | 'feedback' | 'quote_request'

export interface AdminNotification {
  id: number
  type: NotificationType
  reference_id: string
  title: string
  summary: string | null
  created_at: string
  read: boolean
}

// Where clicking a notification of this type should take the admin — the
// dashboard has multiple tabs behind one nav item, so these deep-link
// straight to the right tab via a query param the dashboard reads on mount.
export const NOTIFICATION_TYPE_ROUTE: Record<NotificationType, string> = {
  quote: '/admin/dashboard?tab=quotes',
  custom_quote: '/admin/dashboard?tab=custom',
  consultation: '/admin/dashboard?tab=consultations',
  newsletter_subscriber: '/admin/newsletter',
  feedback: '/admin/feedback',
  quote_request: '/admin/dashboard?tab=quote_requests',
}

// Which notification types "belong" to each sidebar nav item, so that item
// can show its own red dot independent of the global bell badge.
export const NAV_HREF_NOTIFICATION_TYPES: Record<string, NotificationType[]> = {
  '/admin/dashboard': ['quote', 'custom_quote', 'consultation', 'quote_request'],
  '/admin/newsletter': ['newsletter_subscriber'],
  '/admin/feedback': ['feedback'],
}
