'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { motion } from 'framer-motion'
import { Lock, Mail, ArrowRight } from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  shadow: 'rgba(212, 175, 55, 0.20)',
  border: 'rgba(212, 175, 55, 0.25)',
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      // For demo purposes - hardcoded admin credentials
      // In production, use Supabase Auth or your own authentication
      if (email === 'admin@eventsdistrict.com' && password === 'admin123') {
        localStorage.setItem('admin_logged_in', 'true')
        router.push('/admin/dashboard')
      } else {
        setError('Invalid email or password')
      }
    } catch (err) {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="h-px w-full absolute top-0" style={{ background: gold.metallic }} />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 rounded-2xl border"
        style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: gold.metallic }}>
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
                placeholder="admin@eventsdistrict.com"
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
            <p className="text-red-500 text-xs text-center">{error}</p>
          )}
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 disabled:opacity-50"
            style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="text-[9px] text-foreground/30 text-center mt-6">
          Demo credentials: admin@eventsdistrict.com / admin123
        </p>
      </motion.div>
    </div>
  )
}