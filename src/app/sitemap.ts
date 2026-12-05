// src/app/sitemap.ts
// Replaces public/sitemap.xml with Next.js's generated-sitemap file
// convention (served at /sitemap.xml). Keeps the same static routes,
// priorities, and change frequencies the old static file had, and adds
// every published blog post.

import type { MetadataRoute } from 'next'
import { getBlogPosts, getPortfolioProjects } from '@/lib/data'

// Matches the host the old public/sitemap.xml used for every URL.
const SITE_URL = 'https://eventsdistrict.co.ke'

const STATIC_ROUTES: Array<{
  path: string
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  priority: number
}> = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/services', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/portfolio', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/quote', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/quote/wedding', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/quote/birthday', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote/graduation', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote/picnic', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote/traditional-ceremony', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/blog', changeFrequency: 'daily', priority: 0.8 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  let blogEntries: MetadataRoute.Sitemap = []
  try {
    const posts = await getBlogPosts()
    blogEntries = posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.updated_at),
      changeFrequency: 'monthly',
      priority: 0.6,
    }))
  } catch (error) {
    console.error('[sitemap] Failed to load blog posts:', error)
  }

  let portfolioEntries: MetadataRoute.Sitemap = []
  try {
    const projects = await getPortfolioProjects()
    portfolioEntries = projects.map((project) => ({
      url: `${SITE_URL}/portfolio/${project.id}`,
      lastModified: new Date(project.updated_at),
      changeFrequency: 'monthly',
      priority: 0.6,
    }))
  } catch (error) {
    console.error('[sitemap] Failed to load portfolio projects:', error)
  }

  return [...staticEntries, ...blogEntries, ...portfolioEntries]
}
