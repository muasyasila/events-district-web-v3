// src/lib/portfolioIcons.ts
// Curated Lucide icon set for portfolio categories. Only an icon *name*
// (one of these keys) is stored in the database — the actual component is
// resolved from this map on both the admin icon picker and the public
// portfolio page, so neither has to store JSX.

import {
  Heart,
  Star,
  Camera,
  Crown,
  Gem,
  Sparkles,
  PartyPopper,
  Trophy,
  Users,
  MapPin,
  Calendar,
  Wine,
  Mic2,
  Palette,
  Music,
  Music2,
  Utensils,
  Building2,
  Briefcase,
  Gift,
  Cake,
  Flower2,
  GlassWater,
  Award,
  Sun,
  Moon,
  Flame,
  Diamond,
  Clapperboard,
  Theater,
  Wand2,
  type LucideIcon,
} from 'lucide-react'

export const PORTFOLIO_ICON_MAP: Record<string, LucideIcon> = {
  Heart,
  Star,
  Camera,
  Crown,
  Gem,
  Sparkles,
  PartyPopper,
  Trophy,
  Users,
  MapPin,
  Calendar,
  Wine,
  Mic2,
  Palette,
  Music,
  Music2,
  Utensils,
  Building2,
  Briefcase,
  Gift,
  Cake,
  Flower2,
  GlassWater,
  Award,
  Sun,
  Moon,
  Flame,
  Diamond,
  Clapperboard,
  Theater,
  Wand2,
}

export const PORTFOLIO_ICON_NAMES = Object.keys(PORTFOLIO_ICON_MAP)

export function getPortfolioIcon(name: string | null | undefined): LucideIcon {
  return (name && PORTFOLIO_ICON_MAP[name]) || Sparkles
}
