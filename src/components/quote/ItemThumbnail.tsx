import type { CSSProperties } from 'react'
import {
  Tent,
  Sofa,
  Lamp,
  Flower2,
  PartyPopper,
  Image as ImageIcon,
  Cake,
  UtensilsCrossed,
  Wrench,
  Armchair,
  Signpost,
  Music,
  Package,
  type LucideIcon,
} from 'lucide-react'

// Icon shown when an item has no photo — a category-appropriate glyph
// on the site's gold tile, instead of an unrelated stock photo.
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  tents: Tent,
  'tents & structures': Tent,
  furniture: Sofa,
  comfort: Armchair,
  decor: Lamp,
  'decor & lighting': Lamp,
  florals: Flower2,
  balloons: PartyPopper,
  backdrops: ImageIcon,
  dessert: Cake,
  tableware: UtensilsCrossed,
  dining: UtensilsCrossed,
  gear: Wrench,
  signage: Signpost,
  entertainment: Music,
}

interface ItemThumbnailProps {
  src?: string
  alt: string
  category?: string
  className?: string
  iconClassName?: string
  style?: CSSProperties
}

// Drop-in replacement for a plain <img> thumbnail: renders the real photo
// when one exists, otherwise a category icon on a gold gradient tile.
export function ItemThumbnail({
  src,
  alt,
  category,
  className = 'w-full h-full object-cover',
  iconClassName = 'w-1/3 h-1/3',
  style,
}: ItemThumbnailProps) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : ''
  const hasValidImage = Boolean(
    normalizedSrc && normalizedSrc !== 'null' && normalizedSrc !== 'undefined'
  )

  if (hasValidImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={normalizedSrc} alt={alt} className={className} style={style} />
  }

  const Icon = (category && CATEGORY_ICONS[category.toLowerCase()]) || Package
  return (
    <div
      className="w-full h-full flex items-center justify-center"
      style={{ background: 'var(--gold-glow)' }}
    >
      <Icon className={iconClassName} style={{ color: 'var(--gold-light)' }} strokeWidth={1.5} />
    </div>
  )
}
