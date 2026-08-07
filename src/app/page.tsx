import Hero from '@/components/home/Hero'
import BrandStatement from '@/components/home/BrandStatement'
import EventShowcase from '@/components/home/EventShowcase'
import ProcessStrip from '@/components/home/ProcessStrip'
import { ServicesCodex } from '@/components/quote/ServicesCodex'
import { JournalTeaser } from '@/components/home/JournalTeaser'
import { ContactAtelier } from '@/components/home/ContactAtelier'
import { getWeddingPackageTierPricing, getBlogPosts, type WeddingTierPricing } from '@/lib/data'
import type { BlogPost } from '@/types/blog'

export default async function Home() {
  let weddingPricing: WeddingTierPricing | undefined
  try {
    weddingPricing = await getWeddingPackageTierPricing()
  } catch (error) {
    console.error('[Home] Failed to fetch live wedding package pricing:', error)
  }

  // Unsliced — the homepage section itself splits this into a pinned/latest
  // hero, two trending tiles, and a carousel for the remainder (see
  // JournalTeaser.tsx), so it needs the full list to pick from, not just
  // the first few.
  let journalPosts: BlogPost[] = []
  try {
    journalPosts = await getBlogPosts()
  } catch (error) {
    console.error('[Home] Failed to fetch latest journal posts:', error)
  }

  return (
    <main>
      <Hero />
      <BrandStatement />
      <ServicesCodex weddingPricing={weddingPricing} />
      <EventShowcase />
      <ProcessStrip />
      <JournalTeaser posts={journalPosts} />
      <ContactAtelier />
    </main>
  )
}
