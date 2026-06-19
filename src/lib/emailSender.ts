// src/lib/emailSender.ts

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface SendEmailResult {
  success: boolean
  error?: any
  data?: any
}

export async function sendEmail(to: string, subject: string, html: string): Promise<SendEmailResult> {
  // If no API key, log and return mock success (for development)
  if (!process.env.RESEND_API_KEY) {
    console.log('[Mock Email] To:', to)
    console.log('[Mock Email] Subject:', subject)
    console.log('[Mock Email] HTML length:', html.length)
    return { success: true, data: { id: 'mock_' + Date.now() } }
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'Events District <hello@eventsdistrict.co.ke>',
      to: [to],
      subject: subject,
      html: html,
    })
    
    if (error) {
      console.error('Resend error:', error)
      return { success: false, error }
    }
    
    return { success: true, data }
  } catch (error) {
    console.error('Email sending error:', error)
    return { success: false, error }
  }
}

// Send admin notification (optional)
export async function sendAdminNotification(quote: any) {
  const subject = `📋 New Quote: KES ${quote.total_price.toLocaleString()}`
  const html = `
    <h2>New Quote Generated</h2>
    <p><strong>Customer:</strong> ${quote.customer_name || 'Anonymous'}</p>
    <p><strong>Email:</strong> ${quote.customer_email}</p>
    <p><strong>Total:</strong> KES ${quote.total_price.toLocaleString()}</p>
    <p><strong>Service:</strong> ${quote.service_id === 1 ? 'Wedding' : 'Other'}</p>
    <p><a href="https://eventsdistrict.co.ke/admin/dashboard">View in Admin Dashboard →</a></p>
  `
  
  await sendEmail(
    process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@eventsdistrict.co.ke',
    subject,
    html
  )
}