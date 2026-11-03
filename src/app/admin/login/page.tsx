'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Lock, Mail, ArrowRight, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { useGold } from '@/hooks/useGold'

const REMEMBER_KEY = 'admin_remember_email'

export default function AdminLoginPage() {
  const gold = useGold()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()

  // ─── Prefill remembered email ───
  useEffect(() => {
    const remembered = localStorage.getItem(REMEMBER_KEY)
    if (remembered) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser-only value on mount
      setEmail(remembered)
    }
  }, [])

  // ─── Check if already logged in (real session, not just the UI flag) ───
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.push('/admin/dashboard')
        return
      }
      localStorage.removeItem('admin_logged_in')
      setCheckingSession(false)
    })
  }, [router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        setError('Invalid email or password')
        return
      }

      const { data: roleRecord, error: roleError } = await supabase
        .from('admin_roles')
        .select('role, is_active')
        .eq('user_id', data.user.id)
        .eq('is_active', true)
        .maybeSingle()

      if (
        roleError ||
        !roleRecord ||
        !['owner', 'admin', 'editor', 'viewer'].includes(roleRecord.role)
      ) {
        await supabase.auth.signOut()
        setError('Unauthorized access')
        return
      }

      if (rememberMe) {
        localStorage.setItem(REMEMBER_KEY, email)
      } else {
        localStorage.removeItem(REMEMBER_KEY)
      }

      localStorage.setItem('admin_logged_in', 'true')
      router.push('/admin/dashboard')
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center animate-pulse"
          style={gold.getMetallicStyle()}
        >
          <Lock size={16} className="text-black" />
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      {/* ─── TOP GOLD LINE ─── */}
      <div className="h-px w-full absolute top-0 left-0" style={gold.getMetallicStyle()} />

      {/* ─── THEME TOGGLE ─── */}
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle
          className="text-foreground/50 hover:text-foreground hover:bg-foreground/5"
          iconClassName="text-foreground/60"
        />
      </div>

      <div className="h-full w-full flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* ─── BRANDING ─── */}
          <div className="text-center mb-4 sm:mb-6">
            <div className="flex items-baseline justify-center gap-0.5 mb-2">
              <span className="text-xl font-light tracking-[0.15em] uppercase text-foreground">
                Events
              </span>
              <span
                className="text-xl font-bold tracking-[0.15em] uppercase bg-clip-text text-transparent"
                style={{ backgroundImage: gold.colors.metallic, WebkitBackgroundClip: 'text' }}
              >
                District
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-widest text-foreground/30">Admin Panel</p>
          </div>

          <div
            className="p-5 sm:p-8 rounded-2xl border"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <div className="text-center mb-4 sm:mb-6">
              <div
                className="w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3 transition-transform hover:scale-105"
                style={gold.getMetallicStyle()}
              >
                <Lock size={20} className="text-black" />
              </div>
              <h1 className="text-xl sm:text-2xl font-light text-foreground">Admin Login</h1>
              <p className="text-foreground/40 text-xs sm:text-sm mt-1">
                Enter your credentials to access the dashboard
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5 sm:space-y-4">
              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Email Address</label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-3 pl-10 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    placeholder="admin@eventsdistrict.co.ke"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="text-xs text-foreground/50 mb-1 block">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-3 pl-10 pr-10 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-controls="admin-password"
                    className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full p-2 text-foreground/40 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-foreground/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() =>
                    toast.error('Please contact your administrator to reset your password.')
                  }
                  className="text-foreground/40 hover:text-foreground transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20"
                >
                  <AlertCircle size={14} className="text-red-500 shrink-0" />
                  <p className="text-red-500 text-xs">{error}</p>
                </motion.div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-[1.02] hover:shadow-lg disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2"
                style={{ ...gold.getMetallicStyle(), ...gold.getShadowStyle() }}
              >
                {loading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <>
                    Login
                    <ArrowRight size={12} />
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
