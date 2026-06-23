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
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .insert([{
        quote_token: emailData.quote_token,
        customer_email: emailData.customer_email,
        customer_name: emailData.customer_name || 'there',
        email_type: emailData.email_type,
        scheduled_for: emailData.scheduled_for,
        status: 'pending'
      }])
      .select()
      .single()
    
    if (error) {
      console.error('[emailQueue] Error queueing email:', error)
      return null
    }
    
    console.log(`[emailQueue] ✅ Queued ${emailData.email_type} for ${emailData.customer_email}`)
    return data
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return null
  }
}

/**
 * Schedule all emails for a new quote
 * Always schedules quote_ready immediately, and schedules future emails
 */
export async function scheduleQuoteEmails(
  quoteToken: string,
  customerEmail: string,
  customerName: string,
  expiresAt: string
) {
  try {
    const now = new Date()
    const expiryDate = new Date(expiresAt)
    
    // Calculate days until expiration
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    console.log(`[emailQueue] Scheduling emails for ${customerEmail} (expires in ${daysUntilExpiry} days)`)

    // ─── ALWAYS SCHEDULE: Quote Ready (immediate) ──────────────────────────
    // Send immediately (1 minute delay to ensure quote is saved)
    const immediateDate = new Date(now.getTime() + 1 * 60 * 1000)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'quote_ready',
      scheduled_for: immediateDate.toISOString()
    })

    // ─── ONLY SCHEDULE FUTURE EMAILS IF QUOTE IS VALID FOR 15+ DAYS ────────
    if (daysUntilExpiry >= 15) {
      // Discount offer (Day 1)
      const discountDate = new Date(now)
      discountDate.setDate(discountDate.getDate() + 1)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'discount_offer',
        scheduled_for: discountDate.toISOString()
      })

      // Inspiration (Day 3)
      const inspirationDate = new Date(now)
      inspirationDate.setDate(inspirationDate.getDate() + 3)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'inspiration',
        scheduled_for: inspirationDate.toISOString()
      })

      // Expiration warning (Day 13)
      const warningDate = new Date(now)
      warningDate.setDate(warningDate.getDate() + 13)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'expiration_warning',
        scheduled_for: warningDate.toISOString()
      })

      // Final warning (Day 14)
      const finalDate = new Date(now)
      finalDate.setDate(finalDate.getDate() + 14)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'final_warning',
        scheduled_for: finalDate.toISOString()
      })

      // Expired (Day 15)
      const expiredDate = new Date(now)
      expiredDate.setDate(expiredDate.getDate() + 15)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'expired',
        scheduled_for: expiredDate.toISOString()
      })

      console.log(`[emailQueue] ✅ Scheduled 6 emails for ${customerEmail}`)
    } else {
      console.log(`[emailQueue] ✅ Scheduled only quote_ready for ${customerEmail} (quote expires in ${daysUntilExpiry} days)`)
    }

    return { success: true }

  } catch (error) {
    console.error('[emailQueue] Error scheduling emails:', error)
    return { success: false, error }
  }
}

/**
 * Get all pending emails for a quote
 */
export async function getPendingEmailsForQuote(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('quote_token', quoteToken)
      .eq('status', 'pending')
      .order('scheduled_for', { ascending: true })

    if (error) {
      console.error('[emailQueue] Error fetching pending emails:', error)
      return []
    }

    return data
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return []
  }
}

/**
 * Get all emails for a quote (including sent)
 */
export async function getEmailsForQuote(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('quote_token', quoteToken)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('[emailQueue] Error fetching emails:', error)
      return []
    }

    return data
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return []
  }
}

/**
 * Get email statistics for a quote
 */
export async function getQuoteEmailStats(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .select('status')
      .eq('quote_token', quoteToken)

    if (error) {
      console.error('[emailQueue] Error fetching stats:', error)
      return { total: 0, sent: 0, pending: 0, failed: 0 }
    }

    const stats = {
      total: data.length,
      sent: data.filter(e => e.status === 'sent').length,
      pending: data.filter(e => e.status === 'pending').length,
      failed: data.filter(e => e.status === 'failed').length
    }

    return stats
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return { total: 0, sent: 0, pending: 0, failed: 0 }
  }
}