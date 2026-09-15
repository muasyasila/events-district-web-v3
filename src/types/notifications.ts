export type NotificationType =
  | 'quote'
  | 'custom_quote'
  | 'consultation'
  | 'newsletter_subscriber'
  | 'feedback'
  | 'quote_request'
  | 'booking'
  | 'booking_status'
  | 'incoming_email'
  | 'email_failure'
  | 'newsletter_campaign'

export type NotificationId = number | string

export interface AdminNotification {
  id: NotificationId
  type: NotificationType
  reference_id: string
  title: string
  summary: string | null
  created_at: string
  read: boolean
  source: 'database' | 'activity'
}

// Where clicking a notification of this type should take the admin - the
// dashboard has multiple tabs behind one nav item, so these deep-link
// straight to the right tab via a query param the dashboard reads on mount.
export const NOTIFICATION_TYPE_ROUTE: Record<NotificationType, string> = {
  quote: '/admin/dashboard?tab=quotes',
  custom_quote: '/admin/dashboard?tab=custom',
  consultation: '/admin/dashboard?tab=consultations',
  newsletter_subscriber: '/admin/newsletter',
  feedback: '/admin/feedback',
  quote_request: '/admin/dashboard?tab=quote_requests',
  booking: '/admin/bookings',
  booking_status: '/admin/bookings',
  incoming_email: '/admin/email-templates?tab=history',
  email_failure: '/admin/email-templates?tab=history',
  newsletter_campaign: '/admin/newsletter',
}

export function getNotificationRoute(
  notification: Pick<AdminNotification, 'type' | 'reference_id'>
) {
  const baseRoute = NOTIFICATION_TYPE_ROUTE[notification.type]
  const separator = baseRoute.includes('?') ? '&' : '?'
  return `${baseRoute}${separator}focus=${encodeURIComponent(notification.reference_id)}`
}

// Which notification types "belong" to each sidebar nav item, so that item
// can show its own red dot independent of the global bell badge.
export const NAV_HREF_NOTIFICATION_TYPES: Record<string, NotificationType[]> = {
  '/admin/dashboard': ['quote', 'custom_quote', 'consultation', 'quote_request'],
  '/admin/newsletter': ['newsletter_subscriber'],
  '/admin/feedback': ['feedback'],
  '/admin/bookings': ['booking', 'booking_status'],
  '/admin/email-templates': ['incoming_email', 'email_failure'],
}
