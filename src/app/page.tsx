import { ServicesCodex } from '@/components/ServicesCodex'
import { QuoteEngineClient } from '@/components/QuoteEngineClient'

export default function Home() {
  return (
    <main>
      {/* Hero / Navbar will come later */}
      <ServicesCodex />
      <QuoteEngineClient />
    </main>
  )
}