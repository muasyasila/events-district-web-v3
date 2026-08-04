'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface ServiceRow {
  id: number
  name: string
  slug: string
}

export default function TestPage() {
  const [services, setServices] = useState<ServiceRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        console.log('Fetching services...')
        const { data, error } = await supabase.from('services').select('*')

        if (error) {
          console.error('Supabase error:', error)
          setError(error.message)
        } else {
          console.log('Services found:', data)
          setServices(data || [])
        }
      } catch (err) {
        console.error('Caught error:', err)
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Database Test</h1>

      {error && (
        <div className="bg-red-500/20 border border-red-500 p-4 rounded mb-4">
          <p className="text-red-500">Error: {error}</p>
        </div>
      )}

      <div className="bg-green-500/20 border border-green-500 p-4 rounded mb-4">
        <p>✅ Supabase URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Set' : 'Missing'}</p>
        <p>✅ Services found: {services.length}</p>
      </div>

      {services.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-bold">Services:</h2>
          {services.map((service) => (
            <div key={service.id} className="border p-2 rounded">
              {service.id}. {service.name} ({service.slug})
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
