// src/types/newsletter.ts

export type CampaignStatus =
  'draft' | 'scheduled' | 'sending' | 'sent' | 'sent_with_errors' | 'cancelled'

export type SubscriberStatus = 'active' | 'unsubscribed' | 'bounced'

export type RecipientStatus = 'sent' | 'opened' | 'failed'

export interface NewsletterCampaign {
  id: number
  name: string
  subject: string
  html_content: string
  status: CampaignStatus
  scheduled_for: string | null
  sent_count: number
  open_count: number
  created_at: string
  sent_at: string | null
}

export interface NewsletterSubscriber {
  id: number
  email: string
  name: string | null
  source: string
  status: SubscriberStatus
  subscribed_at: string
  unsubscribed_at: string | null
}

export interface CampaignRecipient {
  id?: number
  campaign_id: number
  subscriber_id: number
  status: RecipientStatus
  sent_at: string | null
  opened_at?: string | null
}
