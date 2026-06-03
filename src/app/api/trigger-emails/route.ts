import { NextResponse } from 'next/server'

// Simple endpoint to trigger email processing
// Can be called from a cron job service like cron-job.org
export async function GET() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/process-emails`)
    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to trigger emails' }, { status: 500 })
  }
}