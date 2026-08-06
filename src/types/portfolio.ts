// src/types/portfolio.ts

export interface PortfolioCategory {
  id: number
  name: string
  icon: string
  display_order: number
  is_active: boolean
}

export interface PortfolioImage {
  id: number
  project_id: number
  image_url: string
  display_order: number
}

export interface PortfolioProject {
  id: number
  category_id: number | null
  title: string
  location: string | null
  guest_count: number | null
  event_date_label: string | null
  description: string | null
  highlights: string[]
  hero_image_url: string | null
  display_order: number
  is_published: boolean
  created_at: string
  updated_at: string
}

// Project as returned to the public site: category resolved and gallery
// images flattened to an ordered array of URLs.
export interface PortfolioProjectWithDetails extends PortfolioProject {
  category: { id: number; name: string; icon: string } | null
  images: string[]
}
