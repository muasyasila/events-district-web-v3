// app/robots.ts
import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/api/',
        '/_next/',
        '/_vercel/',
        '/server/',
        '/server-sitemap.xml',
        '/feed.xml',
        '/site.webmanifest',
        '/sw.js',
        '/workbox-*',
      ],
    },
    sitemap: 'https://www.eventsdistrict.co.ke/sitemap.xml',
  }
}
