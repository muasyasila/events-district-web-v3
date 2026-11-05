export const siteUrl = 'https://www.eventsdistrict.co.ke'
export const siteName = 'Events District'

export const defaultRobots = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    noimageindex: false,
    'max-video-preview': -1,
    'max-image-preview': 'large' as const,
    'max-snippet': -1,
  },
}

export const ogImages = [
  {
    url: '/og-image.jpg',
    width: 1200,
    height: 630,
    alt: 'Events District - event design and decor in Nairobi, Kenya',
    type: 'image/jpeg',
  },
]
