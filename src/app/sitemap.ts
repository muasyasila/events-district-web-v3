// src/app/sitemap.ts
// Replaces public/sitemap.xml with Next.js's generated-sitemap file
// convention (served at /sitemap.xml). Keeps the same static routes,
// priorities, and change frequencies the old static file had, and adds
// every published blog post.

import type { MetadataRoute } from 'next'
import { getBlogPosts, getPortfolioProjects, getPublicCatalogItems } from '@/lib/data'
import { siteUrl } from '@/lib/seo'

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
  { path: '/items', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/quote/wedding', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/quote/birthday', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote/graduation', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/quote/picnic', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/blog', changeFrequency: 'daily', priority: 0.8 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  let dynamicEntries: MetadataRoute.Sitemap = []
  try {
    const [posts, items, projects] = await Promise.all([
      getBlogPosts(),
      getPublicCatalogItems(),
      getPortfolioProjects(),
    ])

    dynamicEntries = [
      ...posts.map((post) => ({
        url: `${siteUrl}/blog/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
      ...items.map((item) => ({
        url: `${siteUrl}/items/${item.id}`,
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      })),
      ...projects.map((project) => ({
        url: `${siteUrl}/portfolio/${project.id}`,
        lastModified: new Date(project.updated_at),
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ]
  } catch (error) {
    console.error('[sitemap] Failed to load published page data:', error)
  }

  return [...staticEntries, ...dynamicEntries]
}
