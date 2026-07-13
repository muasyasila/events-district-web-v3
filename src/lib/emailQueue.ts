// src/lib/emailQueue.ts

import { supabase } from './supabase'

// ─── Types ──────────────────────────────────────────────────────────────────────
export interface QueuedEmail {
  id?: string
  quote_token: string
  customer_email: string
  customer_name: string
  email_type: 
    | 'quote_ready' 
    | 'check_in' 
    | 'halfway_reminder' 
    | 'nudge' 
    | 'reminder' 
    | 'final_warning' 
    | 'expired'
    | 'discount_offer' 
    | 'inspiration' 
    | 'expiration_warning' 
  scheduled_for: string
  status: 'pending' | 'sent' | 'failed' | 'paused' | 'cancelled'
  sent_at?: string
  created_at?: string
}

export interface QuoteEmailStatus {
  quoteToken: string
  emails: QueuedEmail[]
  stats: {
    total: number
    sent: number
    pending: number
    paused: number
    cancelled: number
    failed: number
  }
  isActive: boolean
}

// ─── Add email to queue ──────────────────────────────────────────────────────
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

// ─── Schedule all emails for a new quote (Duolingo-style) ─────────────────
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

    // ─── 1. Day 0: Quote Ready (immediate) ──────────────────────────────
    const immediateDate = new Date(now.getTime() + 1 * 60 * 1000) // 1 minute delay
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'quote_ready',
      scheduled_for: immediateDate.toISOString()
    })

    // ─── Only schedule future emails if quote is valid for 15+ days ──────
    if (daysUntilExpiry >= 15) {
      
      // ─── 2. Day 3: Midpoint Check-In ──────────────────────────────────
      const checkInDate = new Date(now)
      checkInDate.setDate(checkInDate.getDate() + 3)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'check_in',
        scheduled_for: checkInDate.toISOString()
      })

      // ─── 3. Day 7: Halfway Mark ────────────────────────────────────────
      const halfwayDate = new Date(now)
      halfwayDate.setDate(halfwayDate.getDate() + 7)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'halfway_reminder',
        scheduled_for: halfwayDate.toISOString()
      })

      // ─── 4. Day 9: Quick Nudge ─────────────────────────────────────────
      const nudgeDate = new Date(now)
      nudgeDate.setDate(nudgeDate.getDate() + 9)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'nudge',
        scheduled_for: nudgeDate.toISOString()
      })

      // ─── 5. Day 12: Reminder ───────────────────────────────────────────
      const reminderDate = new Date(now)
      reminderDate.setDate(reminderDate.getDate() + 12)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'reminder',
        scheduled_for: reminderDate.toISOString()
      })

      // ─── 6. Day 14: Final Call ─────────────────────────────────────────
      const finalDate = new Date(now)
      finalDate.setDate(finalDate.getDate() + 14)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'final_warning',
        scheduled_for: finalDate.toISOString()
      })

      // ─── 7. Day 15: Expired ────────────────────────────────────────────
      const expiredDate = new Date(now)
      expiredDate.setDate(expiredDate.getDate() + 15)
      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: 'expired',
        scheduled_for: expiredDate.toISOString()
      })

      console.log(`[emailQueue] ✅ Scheduled 7 emails for ${customerEmail}`)
    } else {
      console.log(`[emailQueue] ✅ Scheduled only quote_ready for ${customerEmail} (quote expires in ${daysUntilExpiry} days)`)
    }

    return { success: true }

  } catch (error) {
    console.error('[emailQueue] Error scheduling emails:', error)
    return { success: false, error }
  }
}

// ─── Admin Controls ──────────────────────────────────────────────────────────

/**
 * Pause all pending emails for a quote
 */
export async function pauseQuoteEmails(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .update({ status: 'paused' })
      .eq('quote_token', quoteToken)
      .eq('status', 'pending')
      .select()
    
    if (error) {
      console.error('[emailQueue] Error pausing emails:', error)
      return { success: false, error }
    }
    
    console.log(`[emailQueue] ⏸️ Paused ${data?.length || 0} emails for ${quoteToken}`)
    return { success: true, count: data?.length || 0 }
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return { success: false, error }
  }
}

/**
 * Resume paused emails for a quote
 */
export async function resumeQuoteEmails(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .update({ status: 'pending' })
      .eq('quote_token', quoteToken)
      .eq('status', 'paused')
      .select()
    
    if (error) {
      console.error('[emailQueue] Error resuming emails:', error)
      return { success: false, error }
    }
    
    console.log(`[emailQueue] ▶️ Resumed ${data?.length || 0} emails for ${quoteToken}`)
    return { success: true, count: data?.length || 0 }
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return { success: false, error }
  }
}

/**
 * Cancel all pending emails for a quote (permanently stop)
 */
export async function cancelQuoteEmails(quoteToken: string) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .update({ status: 'cancelled' })
      .eq('quote_token', quoteToken)
      .in('status', ['pending', 'paused'])
      .select()
    
    if (error) {
      console.error('[emailQueue] Error cancelling emails:', error)
      return { success: false, error }
    }
    
    console.log(`[emailQueue] 🛑 Cancelled ${data?.length || 0} emails for ${quoteToken}`)
    return { success: true, count: data?.length || 0 }
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return { success: false, error }
  }
}

/**
 * Get email status for a quote (for admin panel)
 */
export async function getQuoteEmailStatus(quoteToken: string): Promise<QuoteEmailStatus | null> {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('quote_token', quoteToken)
      .order('scheduled_for', { ascending: true })
    
    if (error) {
      console.error('[emailQueue] Error fetching email status:', error)
      return null
    }

    if (!data || data.length === 0) {
      return null
    }

    const stats = {
      total: data.length,
      sent: data.filter(e => e.status === 'sent').length,
      pending: data.filter(e => e.status === 'pending').length,
      paused: data.filter(e => e.status === 'paused').length,
      cancelled: data.filter(e => e.status === 'cancelled').length,
      failed: data.filter(e => e.status === 'failed').length
    }

    const isActive = stats.pending > 0 || stats.paused > 0

    return {
      quoteToken,
      emails: data,
      stats,
      isActive
    }
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return null
  }
}

// ─── Get all pending emails for a quote ─────────────────────────────────────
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
      return { total: 0, sent: 0, pending: 0, paused: 0, cancelled: 0, failed: 0 }
    }

    const stats = {
      total: data.length,
      sent: data.filter(e => e.status === 'sent').length,
      pending: data.filter(e => e.status === 'pending').length,
      paused: data.filter(e => e.status === 'paused').length,
      cancelled: data.filter(e => e.status === 'cancelled').length,
      failed: data.filter(e => e.status === 'failed').length
    }

    return stats
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return { total: 0, sent: 0, pending: 0, paused: 0, cancelled: 0, failed: 0 }
  }
}

// ─── Update a single email's status ─────────────────────────────────────────
export async function updateEmailStatus(emailId: string, status: QueuedEmail['status']) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .update({ status })
      .eq('id', emailId)
      .select()
      .single()
    
    if (error) {
      console.error('[emailQueue] Error updating email status:', error)
      return null
    }
    
    console.log(`[emailQueue] ✅ Updated email ${emailId} to ${status}`)
    return data
  } catch (error) {
    console.error('[emailQueue] Error:', error)
    return null
  }
}