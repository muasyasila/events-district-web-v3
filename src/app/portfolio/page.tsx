import { getPortfolioCategories, getPortfolioProjects } from '@/lib/data'
import { PortfolioClient } from '@/components/portfolio/PortfolioClient'

export default async function PortfolioPage() {
  const [categories, projects] = await Promise.all([
    getPortfolioCategories(),
    getPortfolioProjects(),
  ])

  return <PortfolioClient categories={categories} projects={projects} />
}
