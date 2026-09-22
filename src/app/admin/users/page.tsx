'use client'

import { useEffect, useState } from 'react'
import {
  Activity,
  Loader2,
  MailPlus,
  Shield,
  Trash2,
  UserCog,
  UserRoundCheck,
  UserRoundX,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminFetch } from '@/lib/adminFetch'
import { useConfirm } from '@/hooks/useConfirm'
import { useGold } from '@/hooks/useGold'

const roles = ['owner', 'admin', 'editor', 'viewer'] as const
type AdminRole = (typeof roles)[number]

interface StaffUser {
  id: string
  email: string
  role: AdminRole
  is_active: boolean
  created_at: string
  last_sign_in_at: string | null
  invited_at: string | null
  email_confirmed_at: string | null
  is_current_user: boolean
}

interface AuditEntry {
  id: number
  action: string
  resource_type: string
  created_at: string
}

interface UsersResponse {
  users: StaffUser[]
  audit: AuditEntry[]
  current_role: AdminRole
}

function formatDate(value: string | null): string {
  if (!value) return 'Never'
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value)
  )
}

export default function AdminUsersPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const [data, setData] = useState<UsersResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [showInvite, setShowInvite] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AdminRole>('editor')
  const [search, setSearch] = useState('')

  const canManage = data?.current_role === 'owner'
  const canViewAudit = data?.current_role === 'owner' || data?.current_role === 'admin'

  async function loadUsers() {
    setLoading(true)
    const response = await adminFetch(`/api/admin/users?audit=${canViewAudit}`)
    if (!response.ok) {
      toast.error('Unable to load staff accounts')
      setLoading(false)
      return
    }
    setData((await response.json()) as UsersResponse)
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads authenticated browser data on mount
    loadUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canViewAudit])

  async function inviteStaff(event: React.FormEvent) {
    event.preventDefault()
    setBusyId('invite')
    const response = await adminFetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'invite', email, role }),
    })
    setBusyId(null)
    if (!response.ok) {
      const result = (await response.json()) as { error?: string }
      toast.error(result.error || 'Unable to invite staff member')
      return
    }
    toast.success('Invitation sent')
    setEmail('')
    setRole('editor')
    setShowInvite(false)
    loadUsers()
  }

  async function updateAccess(user: StaffUser, changes: { role?: AdminRole; is_active?: boolean }) {
    setBusyId(user.id)
    const response = await adminFetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id, ...changes }),
    })
    setBusyId(null)
    if (!response.ok) {
      const result = (await response.json()) as { error?: string }
      toast.error(result.error || 'Unable to update staff account')
      return
    }
    toast.success('Access updated')
    loadUsers()
  }

  async function removeStaff(user: StaffUser) {
    const confirmed = await confirm({
      title: 'Remove staff account?',
      description: `${user.email} will lose access to the admin panel and their Auth account will be removed.`,
      confirmLabel: 'Remove account',
      variant: 'danger',
    })
    if (!confirmed) return
    setBusyId(user.id)
    const response = await adminFetch(`/api/admin/users?user_id=${encodeURIComponent(user.id)}`, {
      method: 'DELETE',
    })
    setBusyId(null)
    if (!response.ok) {
      const result = (await response.json()) as { error?: string }
      toast.error(result.error || 'Unable to remove staff account')
      return
    }
    toast.success('Staff account removed')
    loadUsers()
  }
  const visibleUsers = (data?.users ?? []).filter((user) =>
    user.email.toLowerCase().includes(search.toLowerCase())
  )
  const metrics: Array<{ label: string; value: string | number; icon: LucideIcon }> = [
    { label: 'Staff', value: data?.users.length ?? 0, icon: UserCog },
    {
      label: 'Active',
      value: data?.users.filter((user) => user.is_active).length ?? 0,
      icon: UserRoundCheck,
    },
    { label: 'Role', value: data?.current_role ?? '...', icon: Shield },
  ]

  return (
    <div>
      {dialog}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-light text-foreground">Users</h1>
          <p className="mt-1 text-sm text-foreground/40">
            Manage internal staff access, roles, and account health.
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowInvite(true)}
            className="flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black"
            style={gold.getMetallicStyle()}
          >
            <MailPlus size={14} /> Invite staff
          </button>
        )}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {metrics.map(({ label, value, icon: MetricIcon }) => (
          <div
            key={label}
            className="rounded-2xl border p-5"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <div className="flex items-center justify-between text-foreground/50">
              <span className="text-[10px] uppercase tracking-widest">{label}</span>
              <MetricIcon size={16} />
            </div>
            <p className="mt-3 text-xl font-light capitalize text-foreground">{value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border" style={{ borderColor: gold.colors.border }}>
        <div
          className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: gold.colors.border }}
        >
          <div>
            <h2 className="text-lg font-light text-foreground">Staff directory</h2>
            <p className="text-xs text-foreground/40">
              Roles are enforced by Supabase policies and database triggers.
            </p>
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search email"
            className="rounded-full border border-foreground/15 bg-transparent px-4 py-2 text-sm text-foreground outline-none focus:border-foreground/40"
          />
        </div>
        {loading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="animate-spin text-foreground/40" />
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="p-12 text-center text-sm text-foreground/40">
            No staff accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-widest text-foreground/40">
                <tr>
                  <th className="px-5 py-4">Account</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Last sign-in</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr key={user.id} className="border-t border-foreground/10">
                    <td className="px-5 py-4">
                      <p className="text-foreground">{user.email}</p>
                      <p className="mt-1 text-xs text-foreground/35">
                        Joined {formatDate(user.created_at)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      {canManage ? (
                        <select
                          value={user.role}
                          disabled={busyId === user.id}
                          onChange={(event) =>
                            updateAccess(user, { role: event.target.value as AdminRole })
                          }
                          className="rounded-full border border-foreground/15 bg-background px-3 py-1.5 text-xs capitalize text-foreground"
                        >
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                          <option value="editor">Editor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <span className="capitalize text-foreground/70">{user.role}</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className={user.is_active ? 'text-emerald-600' : 'text-foreground/40'}>
                        {user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-foreground/50">
                      {formatDate(user.last_sign_in_at)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {canManage && !user.is_current_user && (
                          <>
                            <button
                              title={user.is_active ? 'Deactivate account' : 'Activate account'}
                              disabled={busyId === user.id}
                              onClick={() => updateAccess(user, { is_active: !user.is_active })}
                              className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5 hover:text-foreground"
                            >
                              {user.is_active ? (
                                <UserRoundX size={15} />
                              ) : (
                                <UserRoundCheck size={15} />
                              )}
                            </button>
                            <button
                              title="Remove account"
                              disabled={busyId === user.id}
                              onClick={() => removeStaff(user)}
                              className="rounded-full p-2 text-red-500/70 hover:bg-red-500/10 hover:text-red-500"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {canViewAudit && (
        <section className="mt-6 rounded-2xl border" style={{ borderColor: gold.colors.border }}>
          <div
            className="flex items-center gap-2 border-b p-5"
            style={{ borderColor: gold.colors.border }}
          >
            <Activity size={16} className="text-foreground/50" />
            <div>
              <h2 className="text-lg font-light text-foreground">Sensitive activity</h2>
              <p className="text-xs text-foreground/40">Recent access and business-data changes.</p>
            </div>
          </div>
          <div className="divide-y divide-foreground/10">
            {data?.audit.slice(0, 20).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
              >
                <span className="capitalize text-foreground/70">
                  {entry.action.replace('_', ' ')}{' '}
                  <span className="text-foreground/35">{entry.resource_type}</span>
                </span>
                <span className="text-xs text-foreground/40">{formatDate(entry.created_at)}</span>
              </div>
            ))}
            {!data?.audit.length && (
              <p className="p-5 text-sm text-foreground/40">No audited activity yet.</p>
            )}
          </div>
        </section>
      )}

      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={inviteStaff}
            className="w-full max-w-md rounded-2xl border bg-background p-6"
            style={{ borderColor: gold.colors.border }}
          >
            <h2 className="text-xl font-light text-foreground">Invite staff member</h2>
            <p className="mt-1 text-sm text-foreground/40">
              They will receive a Supabase invitation email.
            </p>
            <label className="mt-6 block text-xs text-foreground/50">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full border-b border-foreground/20 bg-transparent py-3 text-sm text-foreground outline-none"
              />
            </label>
            <label className="mt-5 block text-xs text-foreground/50">
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as AdminRole)}
                className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-3 text-sm capitalize text-foreground"
              >
                {roles
                  .filter((item) => item !== 'owner')
                  .map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
              </select>
            </label>
            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded-full px-4 py-2 text-xs text-foreground/60 hover:bg-foreground/5"
              >
                Cancel
              </button>
              <button
                disabled={busyId === 'invite'}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                style={gold.getMetallicStyle()}
              >
                {busyId === 'invite' && <Loader2 size={13} className="animate-spin" />} Send invite
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
