// src/lib/emailQueue.ts

import { supabase } from './supabase'

export interface QueuedEmail {
  id?: string
  quote_token: string
  customer_email: string
  customer_name: string
  email_type: 'quote_ready' | 'discount_offer' | 'inspiration' | 'expiration_warning' | 'final_warning' | 'expired'
  scheduled_for: string
  status: 'pending' | 'sent' | 'failed'
  sent_at?: string
  created_at?: string
}

/**
 * Add email to queue for sending
 */
export async function queueEmail(emailData: Omit<QueuedEmail, 'id' | 'status' | 'created_at'>) {
  const { data, error } = await supabase
    .from('email_queue')
    .insert([{
      quote_token: emailData.quote_token,
      customer_email: emailData.customer_email,
      customer_name: emailData.customer_name,
      email_type: emailData.email_type,
      scheduled_for: emailData.scheduled_for,
      status: 'pending'
    }])
    .select()
    .single()
  
  if (error) {
    console.error('Error queueing email:', error)
    return null
  }
  
  return data
}

/**
 * Schedule all emails for a new quote
 */
export async function scheduleQuoteEmails(
  quoteToken: string,
  customerEmail: string,
  customerName: string,
  expiresAt: string
) {
  const now = new Date()
  const expiryDate = new Date(expiresAt)
  
  // Calculate days until expiration
  const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  
  const emailSchedule = [
    // Email 1: Quote ready (immediate)
    {
      email_type: 'quote_ready' as const,
      scheduled_for: new Date(now.getTime() + 1 * 60 * 1000).toISOString() // 1 minute delay
    },
    // Email 2: Discount offer (Day 1)
    {
      email_type: 'discount_offer' as const,
      scheduled_for: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    // Email 3: Inspiration (Day 3)
    {
      email_type: 'inspiration' as const,
      scheduled_for: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    // Email 4: Expiration warning (Day 13)
    {
      email_type: 'expiration_warning' as const,
      scheduled_for: new Date(now.getTime() + 13 * 24 * 60 * 60 * 1000).toISOString()
    },
    // Email 5: Final warning (Day 14)
    {
      email_type: 'final_warning' as const,
      scheduled_for: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    // Email 6: Expired (Day 15)
    {
      email_type: 'expired' as const,
      scheduled_for: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString()
    }
  ]
  
  // Only schedule if daysUntilExpiry >= 15 (full quote)
  if (daysUntilExpiry >= 15) {
    for (const email of emailSchedule) {
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName,
        email_type: email.email_type,
        scheduled_for: email.scheduled_for
      })
    }
  }
  
  console.log(`Scheduled ${emailSchedule.length} emails for quote ${quoteToken}`)
}