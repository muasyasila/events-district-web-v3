'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { motion } from 'framer-motion'
import { Lock, Mail, ArrowRight } from 'lucide-react'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  // ─── Check if already logged in ───
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('admin_logged_in')
    if (isLoggedIn) {
      router.push('/admin/dashboard')
    }
  }, [router])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    document.body.style.height = '100vh'
    return () => {
      document.body.style.overflow = 'unset'
      document.body.style.height = 'auto'
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        setError('Invalid email or password')
        return
      }

      if (data.user?.user_metadata?.role !== 'admin') {
        await supabase.auth.signOut()
        setError('Unauthorized access')
        return
      }

      localStorage.setItem('admin_logged_in', 'true')
      router.push('/admin/dashboard')

    } catch (err) {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center overflow-hidden relative">
      <div className="h-px w-full absolute top-0 left-0 z-10" style={{ background: gold.metallic }} />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md mx-4 p-8 rounded-2xl border relative"
        style={{ borderColor: gold.border, background: 'var(--gold-glow)' }}
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-transform hover:scale-105" style={{ background: gold.metallic }}>
            <Lock size={24} className="text-black" />
          </div>
          <h1 className="text-2xl font-light text-foreground">Admin Login</h1>
          <p className="text-foreground/40 text-sm mt-2">Enter your credentials to access the dashboard</p>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30" />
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
            <label className="text-xs text-foreground/50 mb-1 block">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-3 pl-10 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
          
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-500 text-xs text-center"
            >
              {error}
            </motion.p>
          )}
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-[1.02] hover:shadow-lg disabled:opacity-50"
            style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
          >
            {loading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full mx-auto"
              />
            ) : (
              'Login'
            )}
          </button>
        </form>
        
        <div className="mt-5 pt-4 border-t text-center" style={{ borderColor: gold.border }}>
          <p className="text-[8px] text-foreground/25 uppercase tracking-[0.15em]">
            🔒 Secured with Supabase Auth
          </p>
        </div>
      </motion.div>
    </div>
  )
}