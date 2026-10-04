import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortfolioProjectDetail } from '@/components/portfolio/PortfolioClient'
import { getPortfolioProjectById } from '@/lib/data'
import { defaultRobots, ogImages, siteName, siteUrl } from '@/lib/seo'

interface PortfolioProjectPageProps {
  params: Promise<{ id: string }>
}

const getCachedProject = cache((id: number) => getPortfolioProjectById(id))

function parseProjectId(value: string): number | null {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function generateMetadata({ params }: PortfolioProjectPageProps): Promise<Metadata> {
  const { id: rawId } = await params
  const id = parseProjectId(rawId)
  if (!id) return {}

  const project = await getCachedProject(id)
  if (!project) return {}

  const title = `${project.title} | Events District`
  const description =
    project.description ||
    `${project.title}${project.location ? ` in ${project.location}` : ''}, designed by Events District.`
  const url = `${siteUrl}/portfolio/${project.id}`
  const images = project.hero_image_url
    ? [{ url: project.hero_image_url, alt: project.title }]
    : ogImages

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: defaultRobots,
    openGraph: {
      type: 'website',
      title,
      description,
      url,
      siteName,
      locale: 'en_KE',
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function PortfolioProjectPage({ params }: PortfolioProjectPageProps) {
  const { id: rawId } = await params
  const id = parseProjectId(rawId)
  if (!id) notFound()

  const project = await getCachedProject(id)
  if (!project) notFound()

  return <PortfolioProjectDetail project={project} />
}
