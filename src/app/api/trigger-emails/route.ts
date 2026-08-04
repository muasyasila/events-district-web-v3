// src/app/api/trigger-emails/route.ts

import { NextResponse } from 'next/server'

/**
 * Trigger endpoint for cron-job.org
 * Calls the process-emails API to send pending emails
 *
 * Requires a shared secret (CRON_SECRET) as either `?secret=` or
 * `Authorization: Bearer` — without it this route would let anyone drain
 * the pending email queue on demand.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 500 })
  }

  const url = new URL(request.url)
  const authHeader = request.headers.get('authorization') || ''
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
  const providedSecret = url.searchParams.get('secret') || bearerToken

  if (providedSecret !== cronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Get the base URL from environment or construct it
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

    // Call the process-emails endpoint
    const response = await fetch(
      `${baseUrl}/api/process-emails?secret=${encodeURIComponent(cronSecret)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`Process emails failed: ${response.status}`)
    }

    const data = await response.json()

    // Log for debugging
    console.log(`[Cron] Processed ${data.processed || 0} emails at ${new Date().toISOString()}`)

    return NextResponse.json({
      success: true,
      processed: data.processed || 0,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[Cron] Error:', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to trigger email processing',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}
