import Hero from '@/components/home/Hero'
import BrandStatement from '@/components/home/BrandStatement'
import EventShowcase from '@/components/home/EventShowcase'
import ProcessStrip from '@/components/home/ProcessStrip'
import TestimonialsSection from '@/components/home/TestimonialsSection'
import { ServicesCodex } from '@/components/quote/ServicesCodex'
import { ContactAtelier } from '@/components/home/ContactAtelier'
import { getWeddingPackageTierPricing, type WeddingTierPricing } from '@/lib/data'

export default async function Home() {
  let weddingPricing: WeddingTierPricing | undefined
  try {
    weddingPricing = await getWeddingPackageTierPricing()
  } catch (error) {
    console.error('[Home] Failed to fetch live wedding package pricing:', error)
  }

  return (
    <main>
      <Hero />
      <BrandStatement />
      <ServicesCodex weddingPricing={weddingPricing} />
      <EventShowcase />
      <ProcessStrip />
      <TestimonialsSection />
      <ContactAtelier />
    </main>
  )
}
