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
  Quote,
  LucideIcon,
} from 'lucide-react'

export type AdminNavItem = {
  href: string
  label: string
  icon: LucideIcon
}

export type AdminNavSection = {
  label: string
  items: AdminNavItem[]
}

export const ADMIN_NAV_PIN_STORAGE_KEY = 'events_district_admin_pinned_nav'

export const adminNavItems: AdminNavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/quotes', label: 'Quotes', icon: FileText },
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

export function getAdminNavItemByHref(href: string): AdminNavItem | undefined {
  return adminNavItems.find((item) => item.href === href)
}

export function getPinnedAdminNavItemHrefs(): string[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const storedValue = window.localStorage.getItem(ADMIN_NAV_PIN_STORAGE_KEY)
    if (!storedValue) {
      return []
    }

    const parsed = JSON.parse(storedValue)
    if (!Array.isArray(parsed)) {
      return []
    }

    const validHrefSet = new Set(adminNavItems.map((item) => item.href))
    const dedupedHrefs = parsed.filter(
      (href): href is string => typeof href === 'string' && validHrefSet.has(href)
    )

    return dedupedHrefs
  } catch {
    return []
  }
}

export function getPinnedAdminNavItems(): AdminNavItem[] {
  return getPinnedAdminNavItemHrefs()
    .map((href) => getAdminNavItemByHref(href))
    .filter((item): item is AdminNavItem => Boolean(item))
}

export function isPinnedAdminNavItem(href: string): boolean {
  return getPinnedAdminNavItemHrefs().includes(href)
}
export const ADMIN_NAV_PIN_CHANGE_EVENT = 'events-district-admin-pins-changed'

export function togglePinnedAdminNavItem(href: string): AdminNavItem[] {
  const current = getPinnedAdminNavItemHrefs()
  const nextHrefs = current.includes(href)
    ? current.filter((itemHref) => itemHref !== href)
    : [href, ...current]

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ADMIN_NAV_PIN_STORAGE_KEY, JSON.stringify(nextHrefs))
    window.dispatchEvent(new Event(ADMIN_NAV_PIN_CHANGE_EVENT))
  }

  return getPinnedAdminNavItems()
}

export function clearPinnedAdminNavItems(): AdminNavItem[] {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ADMIN_NAV_PIN_STORAGE_KEY, JSON.stringify([]))
    window.dispatchEvent(new Event(ADMIN_NAV_PIN_CHANGE_EVENT))
  }

  return []
}
export const adminNavSections: AdminNavSection[] = [
  {
    label: 'Pinned shortcuts',
    items: getPinnedAdminNavItems(),
  },
  {
    label: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/quotes', label: 'Quotes', icon: FileText },
      { href: '/admin/clients', label: 'Clients', icon: Users },
      { href: '/admin/bookings', label: 'Bookings', icon: CalendarClock },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { href: '/admin/services', label: 'Services', icon: Tag },
      { href: '/admin/categories', label: 'Categories', icon: Layers },
      { href: '/admin/items', label: 'Items', icon: Package },
      { href: '/admin/packages', label: 'Packages', icon: ShoppingBag },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/portfolio', label: 'Portfolio', icon: ImageIcon },
      { href: '/admin/hero', label: 'Hero Images', icon: ImageUp },
      { href: '/admin/testimonials', label: 'Testimonials', icon: Quote },
      { href: '/admin/blog', label: 'Blog', icon: Newspaper },
      { href: '/admin/email-templates', label: 'Email Management', icon: Mail },
      { href: '/admin/newsletter', label: 'Newsletter', icon: Users },
      { href: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
    ],
  },
  {
    label: 'Admin',
    items: [
      { href: '/admin/users', label: 'Users', icon: UserCog },
      { href: '/admin/settings', label: 'Settings', icon: SettingsIcon },
    ],
  },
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
  testimonials: 'Testimonials',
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
