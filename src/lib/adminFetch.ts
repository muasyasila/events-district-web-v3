// src/lib/adminFetch.ts
// Client-only: like fetch(), but attaches the current admin session's
// access token so admin-only API routes (guarded by requireAdmin) accept
// the request.

import { supabase } from './supabase'

export async function adminFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const { data: { session } } = await supabase.auth.getSession()

  const headers = new Headers(options.headers)
  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`)
  }

  return fetch(url, { ...options, headers })
}
