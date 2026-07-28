// src/lib/adminAuth.ts
// Server-only: verifies a request carries a valid Supabase session for a
// verified admin, using the same is_admin_secure() check the database's own
// RLS policies rely on. Call this at the top of any admin-only API route.

import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

/**
 * Returns null if the request is from a verified admin, or a NextResponse
 * (401/403) to return immediately otherwise.
 */
export async function requireAdmin(request: Request): Promise<NextResponse | null> {
  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null

  if (!token) {
    return NextResponse.json({ error: 'Missing authorization' }, { status: 401 })
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: userData, error: userError } = await supabase.auth.getUser(token)
  if (userError || !userData?.user) {
    return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
  }

  const { data: isAdmin, error: rpcError } = await supabase.rpc('is_admin_secure')
  if (rpcError || isAdmin !== true) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  return null
}
