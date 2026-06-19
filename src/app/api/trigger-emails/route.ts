// src/app/api/trigger-emails/route.ts

import { NextResponse } from 'next/server'

/**
 * Trigger endpoint for cron-job.org
 * Calls the process-emails API to send pending emails
 */
export async function GET() {
  try {
    // Get the base URL from environment or construct it
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
    
    // Call the process-emails endpoint
    const response = await fetch(`${baseUrl}/api/process-emails`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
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
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}