'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, Package, ShoppingBag, Tag, Layers, LogOut,
  Home, Calendar, Users, Settings
} from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  shadow: 'rgba(212, 175, 55, 0.20)',
  glow: 'rgba(212, 175, 55, 0.07)',
  border: 'rgba(212, 175, 55, 0.25)',
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  const navItems = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/services', label: 'Services', icon: Tag },
    { href: '/admin/categories', label: 'Categories', icon: Layers },
    { href: '/admin/items', label: 'Items', icon: Package },
    { href: '/admin/packages', label: 'Packages', icon: ShoppingBag },
  ]

  const handleLogout = () => {
    localStorage.removeItem('admin_logged_in')
    window.location.href = '/admin/login'
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 min-h-screen border-r" style={{ borderColor: gold.border }}>
          <div className="p-6">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
                <Package size={14} className="text-black" />
              </div>
              <span className="text-sm font-light">Admin Panel</span>
            </div>
            
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                      isActive 
                        ? 'text-foreground' 
                        : 'text-foreground/50 hover:text-foreground hover:bg-foreground/5'
                    }`}
                    style={isActive ? { background: gold.glow, borderLeft: `2px solid ${gold.light}` } : {}}
                  >
                    <Icon size={16} />
                    {item.label}
                  </Link>
                )
              })}
            </nav>
            
            <div className="absolute bottom-6 left-6 right-6">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-foreground/50 hover:text-foreground hover:bg-foreground/5 w-full transition-all"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </aside>
        
        {/* Main Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  )
}