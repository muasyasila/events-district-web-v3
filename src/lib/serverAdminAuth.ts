import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export type AdminRole = 'owner' | 'admin' | 'editor' | 'viewer'

interface AdminRoleRow {
  user_id: string
  role: string
  is_active: boolean
}

export interface AuthorizedAdmin {
  user: User
  role: AdminRole
}

function getServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error('Server admin credentials are not configured')
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export function getAdminServiceClient(): SupabaseClient {
  return getServiceClient()
}

export async function requireServerAdmin(
  request: Request,
  allowedRoles: AdminRole[] = ['owner', 'admin', 'editor', 'viewer']
): Promise<{ response: NextResponse } | { admin: AuthorizedAdmin; service: SupabaseClient }> {
  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null

  if (!token) {
    return { response: NextResponse.json({ error: 'Missing authorization' }, { status: 401 }) }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    console.error('[ServerAdminAuth] Public Supabase configuration is missing')
    return { response: NextResponse.json({ error: 'Admin service unavailable' }, { status: 503 }) }
  }

  const sessionClient = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data, error } = await sessionClient.auth.getUser(token)

  if (error || !data.user) {
    return { response: NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 }) }
  }

  let service: SupabaseClient
  try {
    service = getServiceClient()
  } catch (configurationError) {
    console.error(
      '[ServerAdminAuth] Service configuration error: SUPABASE_SERVICE_ROLE_KEY must be configured in the production server environment',
      configurationError
    )
    return { response: NextResponse.json({ error: 'Admin service unavailable' }, { status: 503 }) }
  }

  const { data: roleRow, error: roleError } = await service
    .from('admin_roles')
    .select('user_id, role, is_active')
    .eq('user_id', data.user.id)
    .eq('is_active', true)
    .maybeSingle<AdminRoleRow>()

  if (roleError) {
    console.error('[ServerAdminAuth] Role lookup failed', roleError)
    return {
      response: NextResponse.json({ error: 'Unable to verify admin role' }, { status: 503 }),
    }
  }

  const roleValue = roleRow?.role.toLowerCase()
  if (!roleRow || !roleValue || !isAdminRole(roleValue) || !allowedRoles.includes(roleValue)) {
    return {
      response: NextResponse.json({ error: 'Insufficient admin permissions' }, { status: 403 }),
    }
  }

  return { admin: { user: data.user, role: roleValue }, service }
}

export function isAdminRole(value: string): value is AdminRole {
  return value === 'owner' || value === 'admin' || value === 'editor' || value === 'viewer'
}
