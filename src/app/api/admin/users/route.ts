import { NextResponse } from 'next/server'
import { isAdminRole, requireServerAdmin, type AdminRole } from '@/lib/serverAdminAuth'
import type { SupabaseClient } from '@supabase/supabase-js'

interface InviteBody {
  action: 'invite'
  email: string
  role: AdminRole
}

interface RoleUpdateBody {
  user_id: string
  role?: AdminRole
  is_active?: boolean
}

interface AdminRoleRecord {
  user_id: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

async function recordAudit(
  service: SupabaseClient,
  actorUserId: string,
  action: string,
  targetUserId: string | null,
  details: Record<string, unknown>
) {
  const { error } = await service.from('admin_audit_log').insert({
    actor_user_id: actorUserId,
    target_user_id: targetUserId,
    action,
    resource_type: 'admin_user',
    resource_id: targetUserId,
    details,
  })
  if (error) console.error('[AdminUsers] Audit write failed', error)
}

export async function GET(request: Request) {
  const authorization = await requireServerAdmin(request)
  if ('response' in authorization) return authorization.response

  const { service, admin } = authorization
  const { data: roleRows, error: roleError } = await service
    .from('admin_roles')
    .select('user_id, role, is_active, created_at, updated_at')
    .order('created_at', { ascending: true })

  if (roleError) {
    console.error('[AdminUsers] Role list failed', roleError)
    return NextResponse.json({ error: 'Unable to load staff accounts' }, { status: 503 })
  }

  const { data: usersData, error: usersError } = await service.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })

  if (usersError) {
    console.error('[AdminUsers] Auth user list failed', usersError)
    return NextResponse.json({ error: 'Unable to load staff accounts' }, { status: 503 })
  }

  const usersById = new Map(usersData.users.map((user) => [user.id, user]))
  const users = (roleRows as AdminRoleRecord[]).map((roleRow) => {
    const user = usersById.get(roleRow.user_id)
    return {
      id: roleRow.user_id,
      email: user?.email ?? 'Unknown account',
      role: roleRow.role.toLowerCase(),
      is_active: roleRow.is_active,
      created_at: roleRow.created_at,
      updated_at: roleRow.updated_at,
      last_sign_in_at: user?.last_sign_in_at ?? null,
      invited_at: user?.invited_at ?? null,
      email_confirmed_at: user?.email_confirmed_at ?? null,
      is_current_user: user?.id === admin.user.id,
    }
  })

  const url = new URL(request.url)
  let audit: unknown[] = []
  if (
    url.searchParams.get('audit') === 'true' &&
    (admin.role === 'owner' || admin.role === 'admin')
  ) {
    const { data: auditRows, error: auditError } = await service
      .from('admin_audit_log')
      .select(
        'id, actor_user_id, target_user_id, action, resource_type, resource_id, details, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(100)
    if (auditError) {
      console.error('[AdminUsers] Audit list failed', auditError)
      return NextResponse.json({ error: 'Unable to load audit history' }, { status: 503 })
    }
    audit = auditRows ?? []
  }

  return NextResponse.json({ users, audit, current_role: admin.role })
}

export async function POST(request: Request) {
  const authorization = await requireServerAdmin(request, ['owner'])
  if ('response' in authorization) return authorization.response

  const { service, admin } = authorization
  let body: InviteBody
  try {
    body = (await request.json()) as InviteBody
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const email = body.email?.trim().toLowerCase()
  if (body.action !== 'invite' || !email || !isValidEmail(email) || !isAdminRole(body.role)) {
    return NextResponse.json({ error: 'A valid email and role are required' }, { status: 400 })
  }

  const { data: invited, error: inviteError } = await service.auth.admin.inviteUserByEmail(email)
  if (inviteError || !invited.user) {
    console.error('[AdminUsers] Invite failed', inviteError)
    return NextResponse.json({ error: 'Unable to invite staff member' }, { status: 400 })
  }

  const { error: roleError } = await service.from('admin_roles').upsert({
    user_id: invited.user.id,
    role: body.role,
    is_active: true,
    updated_at: new Date().toISOString(),
  })

  if (roleError) {
    console.error('[AdminUsers] Role assignment failed', roleError)
    return NextResponse.json(
      { error: 'Invitation sent but role assignment failed' },
      { status: 503 }
    )
  }

  await recordAudit(service, admin.user.id, 'invite', invited.user.id, { email, role: body.role })
  return NextResponse.json({ success: true })
}

export async function PATCH(request: Request) {
  const authorization = await requireServerAdmin(request, ['owner'])
  if ('response' in authorization) return authorization.response

  const { service, admin } = authorization
  let body: RoleUpdateBody
  try {
    body = (await request.json()) as RoleUpdateBody
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!body.user_id || (body.role === undefined && body.is_active === undefined)) {
    return NextResponse.json({ error: 'A user and change are required' }, { status: 400 })
  }
  if (body.role !== undefined && !isAdminRole(body.role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }
  if (body.user_id === admin.user.id && body.is_active === false) {
    return NextResponse.json({ error: 'You cannot deactivate your own account' }, { status: 400 })
  }

  const { data: existing, error: existingError } = await service
    .from('admin_roles')
    .select('role, is_active')
    .eq('user_id', body.user_id)
    .single()

  if (existingError || !existing) {
    return NextResponse.json({ error: 'Staff account not found' }, { status: 404 })
  }

  const changes: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.role !== undefined) changes.role = body.role
  if (body.is_active !== undefined) changes.is_active = body.is_active

  const { error: updateError } = await service
    .from('admin_roles')
    .update(changes)
    .eq('user_id', body.user_id)
  if (updateError) {
    console.error('[AdminUsers] Role update failed', updateError)
    return NextResponse.json(
      {
        error: updateError.message.includes('last active Owner')
          ? updateError.message
          : 'Unable to update staff account',
      },
      { status: 400 }
    )
  }

  await recordAudit(service, admin.user.id, 'update_access', body.user_id, {
    before: existing,
    after: { role: body.role ?? existing.role, is_active: body.is_active ?? existing.is_active },
  })
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const authorization = await requireServerAdmin(request, ['owner'])
  if ('response' in authorization) return authorization.response

  const { service, admin } = authorization
  const url = new URL(request.url)
  const userId = url.searchParams.get('user_id')
  if (!userId || userId === admin.user.id) {
    return NextResponse.json({ error: 'You cannot remove this account' }, { status: 400 })
  }

  const { data: target, error: targetError } = await service.auth.admin.getUserById(userId)
  if (targetError || !target.user) {
    return NextResponse.json({ error: 'Staff account not found' }, { status: 404 })
  }
  if (target.user.email?.toLowerCase() === 'admin@eventsdistrict.co.ke') {
    return NextResponse.json({ error: 'The break-glass Owner cannot be removed' }, { status: 400 })
  }

  await recordAudit(service, admin.user.id, 'remove', userId, { email: target.user.email ?? null })
  const { error: roleDeleteError } = await service
    .from('admin_roles')
    .delete()
    .eq('user_id', userId)
  if (roleDeleteError) {
    console.error('[AdminUsers] Role removal failed', roleDeleteError)
    return NextResponse.json({ error: 'Unable to remove staff access' }, { status: 400 })
  }

  const { error: deleteError } = await service.auth.admin.deleteUser(userId)
  if (deleteError) {
    console.error('[AdminUsers] Auth removal failed', deleteError)
    return NextResponse.json({ error: 'Unable to remove staff account' }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}
