// src/app/api/newsletter/create-campaign/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { name, subject, html_content, schedule } = await request.json()

    if (!subject || !html_content) {
      return NextResponse.json(
        {
          error: 'Missing required fields: subject, html_content',
        },
        { status: 400 }
      )
    }

    const campaignData = {
      name: name || subject.slice(0, 50),
      subject: subject,
      html_content: html_content,
      status: schedule && new Date(schedule) > new Date() ? 'scheduled' : 'draft',
      scheduled_for: schedule && new Date(schedule) > new Date() ? schedule : null,
      created_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('newsletter_campaigns')
      .insert([campaignData])
      .select()
      .single()

    if (error) {
      console.error('[CreateCampaign] Campaign creation error:', error)
      return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Campaign created successfully',
      campaignId: data.id,
      campaign: data,
    })
  } catch (error) {
    console.error('[CreateCampaign] Create campaign error:', error)
    return NextResponse.json(
      {
        error: 'Failed to create campaign',
      },
      { status: 500 }
    )
  }
}
