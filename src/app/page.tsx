import Hero from '@/components/home/Hero'
import BrandStatement from '@/components/home/BrandStatement'
import EventShowcase from '@/components/home/EventShowcase'
import ProcessStrip from '@/components/home/ProcessStrip'
import TestimonialsSection from '@/components/home/TestimonialsSection'
import { ServicesCodex } from '@/components/ServicesCodex'
import { ContactAtelier } from '@/components/ContactAtelier'

export default function Home() {
  return (
    <main>
      <Hero />
      <BrandStatement />
      <ServicesCodex />
      <EventShowcase />
      <ProcessStrip />
      <TestimonialsSection />
      <ContactAtelier />
    </main>
  )
}