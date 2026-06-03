import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { scheduleQuoteEmails } from '@/lib/emailQueue'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const { 
      token, 
      customer_name, 
      customer_email, 
      customer_phone,
      service_id,
      package_id,
      quote_type,
      guest_count,
      items_snapshot,
      total_price,
      expires_at
    } = body
    
    // Validate required fields
    if (!token || !customer_email || !guest_count || !items_snapshot || !total_price) {
      return NextResponse.json({ 
        error: 'Missing required fields' 
      }, { status: 400 })
    }
    
    // Insert quote into database
    const { data, error } = await supabase
      .from('quotes')
      .insert([{
        token,
        customer_name: customer_name || null,
        customer_email,
        customer_phone: customer_phone || null,
        service_id: service_id || 1, // Default to Wedding (id=1)
        package_id: package_id || null,
        quote_type: quote_type || 'build_your_own',
        guest_count,
        items_snapshot,
        total_price,
        setup_type: body.setup_type || 'theater', 
        status: 'active',
        viewed_count: 0,
        pdf_downloaded: false,
        expires_at: expires_at || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Supabase insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    // After successfully saving the quote, add:
    if (data) {
      // Schedule email sequence
      await scheduleQuoteEmails(
        data.token,
        data.customer_email,
        data.customer_name || '',
        data.expires_at
      )
    }
    
    return NextResponse.json({ success: true, quote: data })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}