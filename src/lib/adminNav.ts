import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Tag,
  Layers,
  CalendarClock,
  Mail,
  Users,
  FileText,
  UserCog,
  SettingsIcon,
  MessageSquare,
  Image as ImageIcon,
  ImageUp,
  Newspaper,
  LucideIcon,
} from 'lucide-react'

export type AdminNavItem = {
  href: string
  label: string
  icon: LucideIcon
}

export const adminNavItems: AdminNavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/quotes', label: 'Build Quote', icon: FileText },
  { href: '/admin/clients', label: 'Clients', icon: Users },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarClock },
  { href: '/admin/services', label: 'Services', icon: Tag },
  { href: '/admin/categories', label: 'Categories', icon: Layers },
  { href: '/admin/items', label: 'Items', icon: Package },
  { href: '/admin/packages', label: 'Packages', icon: ShoppingBag },
  { href: '/admin/portfolio', label: 'Portfolio', icon: ImageIcon },
  { href: '/admin/hero', label: 'Hero Images', icon: ImageUp },
  { href: '/admin/blog', label: 'Blog', icon: Newspaper },

  { href: '/admin/email-templates', label: 'Email Management', icon: Mail },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Users },
  { href: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/admin/users', label: 'Users', icon: UserCog },
  { href: '/admin/settings', label: 'Settings', icon: SettingsIcon },
]

const ROUTE_LABELS: Record<string, string> = {
  admin: 'Admin',
  dashboard: 'Dashboard',
  quotes: 'Build Quote',
  bookings: 'Bookings',
  services: 'Services',
  categories: 'Categories',
  items: 'Items',
  packages: 'Packages',
  portfolio: 'Portfolio',
  hero: 'Hero Images',
  blog: 'Blog',
  tags: 'Tags',
  new: 'New Project',
  users: 'Users',
  'email-templates': 'Email Management',
  newsletter: 'Newsletter',
  feedback: 'Feedback',
  settings: 'Settings',
  login: 'Login',
}

export type BreadcrumbItem = {
  label: string
  href: string
}

export function getBreadcrumbTrail(pathname: string): BreadcrumbItem[] {
  const segments = pathname.split('/').filter(Boolean)
  let href = ''
  return segments.map((segment) => {
    href += `/${segment}`
    return {
      label: ROUTE_LABELS[segment] || segment,
      href,
    }
  })
}
