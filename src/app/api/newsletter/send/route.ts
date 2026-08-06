// src/app/api/newsletter/send/route.ts

import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { enqueueCampaignSend } from '@/lib/newsletterCampaigns'

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { campaignId } = await request.json()

    if (!campaignId) {
      return NextResponse.json({ error: 'Campaign ID required' }, { status: 400 })
    }

    const result = await enqueueCampaignSend(campaignId)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      campaignId,
      queued: result.queued,
      message:
        result.queued > 0
          ? `Queued ${result.queued} emails — they'll go out as the email queue processes.`
          : 'No active subscribers to send to.',
    })
  } catch (error) {
    console.error('[NewsletterSend] Newsletter send error:', error)
    return NextResponse.json({ error: 'Failed to send newsletter' }, { status: 500 })
  }
}
