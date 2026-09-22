export type ConversationStatus = 'open' | 'paused' | 'closed'
export type ConversationDirection = 'inbound' | 'outbound'
export type ConversationMessageStatus = 'received' | 'queued' | 'sent' | 'failed' | 'cancelled'

export interface ConversationMessage {
  id: number
  conversation_id: number
  client_id: string
  quote_id: number | null
  email_queue_id: string | null
  incoming_email_id: number | null
  direction: ConversationDirection
  message_type: string
  from_email: string
  to_email: string
  cc_emails: string[]
  subject: string | null
  html_body: string | null
  text_body: string | null
  provider_message_id: string | null
  in_reply_to: string | null
  status: ConversationMessageStatus
  sent_at: string | null
  received_at: string | null
  created_at: string
}

export interface ClientConversation {
  id: number
  client_id: string
  quote_id: number | null
  status: ConversationStatus
  subject: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
  messages?: ConversationMessage[]
}
