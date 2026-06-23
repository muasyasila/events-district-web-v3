// src/app/api/newsletter/subscribe/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'

export async function POST(request: Request) {
  try {
    const { email, name, source } = await request.json()
    
    // ─── 1. Validate email ──────────────────────────────────────────────────
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }
    
    // Basic email format validation
    if (!email.includes('@') || !email.includes('.')) {
      return NextResponse.json({ 
        error: 'Invalid email address format' 
      }, { status: 400 })
    }
    
    // ─── 2. Check if already subscribed ─────────────────────────────────────
    const { data: existing, error: checkError } = await supabase
      .from('newsletter_subscribers')
      .select('id, status')
      .eq('email', email)
      .single()
    
    if (existing) {
      if (existing.status === 'active') {
        return NextResponse.json({ 
          success: true, 
          message: 'Already subscribed',
          alreadySubscribed: true
        })
      } else {
        // Reactivate
        await supabase
          .from('newsletter_subscribers')
          .update({ 
            status: 'active',
            subscribed_at: new Date().toISOString()
          })
          .eq('id', existing.id)
        
        return NextResponse.json({ 
          success: true, 
          message: 'Re-subscribed successfully'
        })
      }
    }
    
    // ─── 3. Insert new subscriber ──────────────────────────────────────────
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .insert([{
        email: email.trim().toLowerCase(),
        name: name || null,
        source: source || 'website',
        status: 'active'
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Subscribe insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    // ─── 4. Send welcome email (don't await - fire and forget) ────────────
    try {
      await sendEmail(
        email,
        '🎉 Welcome to Events District Newsletter!',
        `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome to Events District</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { text-align: center; padding: 30px 0; border-bottom: 2px solid #D4AF37; }
              .header .gold { color: #D4AF37; font-size: 28px; }
              .content { padding: 30px 0; }
              .features { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
              .feature-item { padding: 15px; background: #f9f5f0; border-radius: 8px; text-align: center; }
              .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold; }
              .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
              .unsubscribe { color: #999; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>✨ <span class="gold">Events District</span></h1>
            </div>
            <div class="content">
              <h2>Hi ${name || 'there'}!</h2>
              <p>Thank you for subscribing to the <strong>Events District Newsletter</strong>.</p>
              <p>You'll receive monthly inspiration, planning tips, and exclusive offers.</p>
              <p><strong>Here's what you can expect:</strong></p>
              <div class="features">
                <div class="feature-item">🎨 Monthly design inspiration</div>
                <div class="feature-item">💡 Expert planning tips</div>
                <div class="feature-item">🎁 Exclusive subscriber-only offers</div>
                <div class="feature-item">📸 Real event showcases</div>
              </div>
              <p style="text-align: center; margin: 30px 0;">
                <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
              </p>
              <p class="unsubscribe">
                <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${email}" style="color: #999;">Unsubscribe anytime</a>
              </p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
              <p><a href="https://eventsdistrict.co.ke" style="color: #D4AF37; text-decoration: none;">eventsdistrict.co.ke</a></p>
            </div>
          </body>
          </html>
        `
      )
    } catch (welcomeError) {
      console.error('Welcome email error:', welcomeError)
      // Don't fail the subscription if welcome email fails
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Subscribed successfully',
      data
    })
    
  } catch (error) {
    console.error('Subscribe error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to subscribe' 
    }, { status: 500 })
  }
}