export type NotificationType =
  'quote' | 'custom_quote' | 'consultation' | 'newsletter_subscriber' | 'feedback'

export interface AdminNotification {
  id: number
  type: NotificationType
  reference_id: string
  title: string
  summary: string | null
  created_at: string
  read: boolean
}

// Where clicking a notification of this type should take the admin.
export const NOTIFICATION_TYPE_ROUTE: Record<NotificationType, string> = {
  quote: '/admin/dashboard',
  custom_quote: '/admin/dashboard',
  consultation: '/admin/dashboard',
  newsletter_subscriber: '/admin/newsletter',
  feedback: '/admin/feedback',
}

// Which notification types "belong" to each sidebar nav item, so that item
// can show its own red dot independent of the global bell badge.
export const NAV_HREF_NOTIFICATION_TYPES: Record<string, NotificationType[]> = {
  '/admin/dashboard': ['quote', 'custom_quote', 'consultation'],
  '/admin/newsletter': ['newsletter_subscriber'],
  '/admin/feedback': ['feedback'],
}
