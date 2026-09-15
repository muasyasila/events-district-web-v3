'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'

export default function AcceptAdminInvitePage() {
  const gold = useGold()
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [checkingInvite, setCheckingInvite] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return
      if (!session?.user.email) {
        setError(
          'This invitation is missing or has expired. Ask an Owner to send a new invitation.'
        )
        setCheckingInvite(false)
        return
      }
      setEmail(session.user.email)
      setCheckingInvite(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  async function completeInvite(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    setSaving(true)
    const { data: sessionData } = await supabase.auth.getSession()
    const user = sessionData.session?.user
    if (!user?.email) {
      setError('Your invitation session has expired. Ask an Owner to send a new invitation.')
      setSaving(false)
      return
    }

    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    const { data: role, error: roleError } = await supabase
      .from('admin_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .maybeSingle()

    if (
      roleError ||
      !role ||
      !role.is_active ||
      !['owner', 'admin', 'editor', 'viewer'].includes(role.role)
    ) {
      await supabase.auth.signOut()
      setError('Your account is not authorized for the admin panel. Contact the Owner.')
      setSaving(false)
      return
    }

    setComplete(true)
    toast.success('Password created. Welcome to the admin panel.')
    window.setTimeout(() => router.replace('/admin/dashboard'), 700)
  }

  if (checkingInvite) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-foreground/50" />
      </div>
    )
  }

  return (
    <div className="fixed inset-0 overflow-auto bg-background">
      <div className="flex min-h-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mb-2 flex items-baseline justify-center gap-0.5">
              <span className="text-xl font-light tracking-[0.15em] uppercase text-foreground">
                Events
              </span>
              <span
                className="bg-clip-text text-xl font-bold tracking-[0.15em] uppercase text-transparent"
                style={{ backgroundImage: gold.colors.metallic, WebkitBackgroundClip: 'text' }}
              >
                District
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-widest text-foreground/30">
              Admin invitation
            </p>
          </div>

          <div
            className="rounded-2xl border p-6 sm:p-8"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            {complete ? (
              <div className="py-8 text-center">
                <CheckCircle2 size={42} className="mx-auto mb-4 text-emerald-500" />
                <h1 className="text-2xl font-light text-foreground">You are all set</h1>
                <p className="mt-2 text-sm text-foreground/50">
                  Taking you to the admin dashboard...
                </p>
              </div>
            ) : (
              <>
                <div className="mb-6 text-center">
                  <div
                    className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full"
                    style={gold.getMetallicStyle()}
                  >
                    <Lock size={20} className="text-black" />
                  </div>
                  <h1 className="text-2xl font-light text-foreground">Set your password</h1>
                  <p className="mt-2 text-sm text-foreground/50">
                    Create the password you will use to access the admin panel.
                  </p>
                </div>

                {email && (
                  <div className="mb-5 flex items-center gap-2 rounded-lg border border-foreground/10 px-3 py-2 text-sm text-foreground/60">
                    <Mail size={15} /> {email}
                  </div>
                )}

                <form onSubmit={completeInvite} className="space-y-4">
                  <label className="block text-xs text-foreground/50">
                    New password
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="mt-2 w-full border-b border-foreground/20 bg-transparent py-3 text-sm text-foreground outline-none focus:border-foreground"
                      autoComplete="new-password"
                    />
                  </label>
                  <label className="block text-xs text-foreground/50">
                    Confirm password
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      className="mt-2 w-full border-b border-foreground/20 bg-transparent py-3 text-sm text-foreground outline-none focus:border-foreground"
                      autoComplete="new-password"
                    />
                  </label>

                  {error && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-500">
                      <AlertCircle size={14} className="mt-0.5 shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                    style={gold.getMetallicStyle()}
                  >
                    {saving ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <>
                        Continue to admin <ArrowRight size={13} />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
