// src/app/api/process-emails/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import {
  getQuoteReadyEmail,
  getDiscountOfferEmail,
  getInspirationEmail,
  getExpirationWarningEmail,
  getFinalWarningEmail,
  getExpiredEmail
} from '@/lib/emailTemplates'

// This would be replaced with actual email sending (Resend, SendGrid, etc.)
async function sendEmail(to: string, subject: string, html: string) {
  console.log(`[EMAIL SIMULATED] To: ${to}, Subject: ${subject}`)
  // TODO: Replace with actual email API call
  // For now, just log and return success
  return { success: true }
}

export async function GET() {
  try {
    // Get pending emails
    const { data: pendingEmails, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .limit(10)
    
    if (error) throw error
    
    if (!pendingEmails || pendingEmails.length === 0) {
      return NextResponse.json({ message: 'No pending emails', processed: 0 })
    }
    
    let processed = 0
    
    for (const email of pendingEmails) {
      try {
        // Get quote details
        const { data: quote, error: quoteError } = await supabase
          .from('quotes')
          .select('*')
          .eq('token', email.quote_token)
          .single()
        
        if (quoteError) throw quoteError
        
        // Generate email content based on type
        let emailContent
        switch (email.email_type) {
          case 'quote_ready':
            emailContent = getQuoteReadyEmail({
              customerName: quote.customer_name,
              quoteTotal: quote.total_price,
              privateLink: `${process.env.NEXT_PUBLIC_BASE_URL}/quote/build/${quote.token}`,
              quoteToken: quote.token,
              expiresAt: quote.expires_at
            })
            break
          case 'discount_offer':
            emailContent = getDiscountOfferEmail({
              customerName: quote.customer_name,
              privateLink: `${process.env.NEXT_PUBLIC_BASE_URL}/quote/build/${quote.token}`,
              quoteToken: quote.token
            })
            break
          case 'inspiration':
            emailContent = getInspirationEmail({
              customerName: quote.customer_name
            })
            break
          case 'expiration_warning':
            emailContent = getExpirationWarningEmail({
              customerName: quote.customer_name,
              privateLink: `${process.env.NEXT_PUBLIC_BASE_URL}/quote/build/${quote.token}`,
              expiresAt: quote.expires_at
            })
            break
          case 'final_warning':
            emailContent = getFinalWarningEmail({
              customerName: quote.customer_name,
              privateLink: `${process.env.NEXT_PUBLIC_BASE_URL}/quote/build/${quote.token}`,
              expiresAt: quote.expires_at
            })
            break
          case 'expired':
            emailContent = getExpiredEmail({
              customerName: quote.customer_name
            })
            break
          default:
            continue
        }
        
        // Send email
        await sendEmail(email.customer_email, emailContent.subject, emailContent.html)
        
        // Update status
        await supabase
          .from('email_queue')
          .update({ status: 'sent', sent_at: new Date().toISOString() })
          .eq('id', email.id)
        
        processed++
      } catch (err) {
        console.error(`Failed to process email ${email.id}:`, err)
        await supabase
          .from('email_queue')
          .update({ status: 'failed' })
          .eq('id', email.id)
      }
    }
    
    return NextResponse.json({ message: `Processed ${processed} emails`, processed })
  } catch (err) {
    console.error('Error processing emails:', err)
    return NextResponse.json({ error: 'Failed to process emails' }, { status: 500 })
  }
}