import { ServicesCmsPage } from '@/components/services/ServicesCmsPage'
import { getMarketingServices } from '@/lib/data'

export default async function ServicesPage() {
  let services
  try {
    services = await getMarketingServices()
  } catch (error) {
    console.error('[Services] Failed to load marketing services:', error)
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-background px-6 text-center">
        <div>
          <h1 className="text-2xl font-light text-foreground">Services are being refreshed</h1>
          <p className="mt-2 text-sm text-foreground/50">
            Please check back shortly or contact our team directly.
          </p>
        </div>
      </main>
    )
  }
  return (
    <ServicesCmsPage
      services={services.filter(
        (service) => !/traditional[-_\s]?ceremon/i.test(`${service.slug} ${service.name}`)
      )}
    />
  )
}
