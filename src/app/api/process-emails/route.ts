// src/app/api/process-emails/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import {
  getQuoteReadyEmail,
  getDiscountOfferEmail,
  getInspirationEmail,
  getExpirationWarningEmail,
  getFinalWarningEmail,
  getExpiredEmail
} from '@/lib/emailTemplates'

export async function GET() {
  try {
    // Get pending emails that are due
    const { data: pendingEmails, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .limit(20) // Process 20 at a time
    
    if (error) {
      console.error('Error fetching pending emails:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    if (!pendingEmails || pendingEmails.length === 0) {
      return NextResponse.json({ 
        message: 'No pending emails to process',
        processed: 0,
        timestamp: new Date().toISOString()
      })
    }
    
    console.log(`[ProcessEmails] Found ${pendingEmails.length} pending emails`)
    
    let processed = 0
    let failed = 0
    
    for (const email of pendingEmails) {
      try {
        // Get quote details
        const { data: quote, error: quoteError } = await supabase
          .from('quotes')
          .select('*')
          .eq('token', email.quote_token)
          .single()
        
        if (quoteError) {
          console.error(`Quote not found for token ${email.quote_token}:`, quoteError)
          await supabase
            .from('email_queue')
            .update({ status: 'failed' })
            .eq('id', email.id)
          failed++
          continue
        }
        
        // Generate email content based on type
        let emailContent
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
        const privateLink = `${baseUrl}/quote/build/${quote.token}`
        
        switch (email.email_type) {
          case 'quote_ready':
            emailContent = getQuoteReadyEmail({
              customerName: quote.customer_name || '',
              quoteTotal: quote.total_price || 0,
              privateLink,
              quoteToken: quote.token,
              expiresAt: quote.expires_at
            })
            break
            
          case 'discount_offer':
            emailContent = getDiscountOfferEmail({
              customerName: quote.customer_name || '',
              privateLink,
              quoteToken: quote.token
            })
            break
            
          case 'inspiration':
            emailContent = getInspirationEmail({
              customerName: quote.customer_name || ''
            })
            break
            
          case 'expiration_warning':
            emailContent = getExpirationWarningEmail({
              customerName: quote.customer_name || '',
              privateLink,
              expiresAt: quote.expires_at
            })
            break
            
          case 'final_warning':
            emailContent = getFinalWarningEmail({
              customerName: quote.customer_name || '',
              privateLink,
              expiresAt: quote.expires_at
            })
            break
            
          case 'expired':
            emailContent = getExpiredEmail({
              customerName: quote.customer_name || ''
            })
            break
            
          default:
            console.log(`Unknown email type: ${email.email_type}`)
            continue
        }
        
        // Send email
        const result = await sendEmail(
          email.customer_email,
          emailContent.subject,
          emailContent.html
        )
        
        if (result.success) {
          // Update status to sent
          await supabase
            .from('email_queue')
            .update({ 
              status: 'sent', 
              sent_at: new Date().toISOString() 
            })
            .eq('id', email.id)
          processed++
          console.log(`[Email] Sent ${email.email_type} to ${email.customer_email}`)
        } else {
          console.error(`Failed to send ${email.email_type} to ${email.customer_email}:`, result.error)
          await supabase
            .from('email_queue')
            .update({ status: 'failed' })
            .eq('id', email.id)
          failed++
        }
        
      } catch (err) {
        console.error(`Error processing email ${email.id}:`, err)
        await supabase
          .from('email_queue')
          .update({ status: 'failed' })
          .eq('id', email.id)
        failed++
      }
    }
    
    return NextResponse.json({
      message: `Processed ${processed} emails, ${failed} failed`,
      processed,
      failed,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Process emails error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}