// src/components/blog/ShareRow.tsx
// Server Component — plain share-intent <a> links (work for anyone sharing
// to their own account; unrelated to which social accounts Events District
// itself runs). Only the copy-link control needs to be a Client Component.
//
// lucide-react (this project's installed version, ^1.16.0) ships no brand
// icons, so these are hand-rolled SVGs, matching the existing convention in
// Footer.tsx (FacebookIcon et al.) and WhatsAppBubble.tsx.

import { CopyLinkButton } from './CopyLinkButton'

const gold = {
  border: 'var(--gold-border)',
}

function WhatsAppIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M16.001 3C9.373 3 4 8.373 4 15.001c0 2.386.696 4.61 1.902 6.481L4 29l7.72-1.865A11.94 11.94 0 0 0 16.001 27C22.629 27 28 21.629 28 15.001 28 8.373 22.629 3 16.001 3zm6.965 17.048c-.29.816-1.687 1.559-2.32 1.659-.594.093-1.348.132-2.175-.137-.494-.16-1.129-.372-1.943-.727-3.42-1.478-5.655-4.912-5.827-5.14-.171-.229-1.397-1.858-1.397-3.545 0-1.687.886-2.517 1.199-2.862.313-.344.684-.43.912-.43.229 0 .458.002.658.012.211.01.494-.08.772.588.29.687.982 2.372 1.068 2.545.086.172.143.373.028.6-.115.229-.172.372-.343.573-.172.2-.36.446-.514.6-.172.172-.352.358-.151.702.2.344.887 1.462 1.906 2.368 1.31 1.166 2.416 1.526 2.762 1.698.343.172.543.143.744-.086.2-.229.858-1.002 1.086-1.346.229-.344.458-.286.772-.172.315.114 1.997.94 2.34 1.112.343.172.572.257.658.4.086.144.086.83-.204 1.646z" />
    </svg>
  )
}

function FacebookIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}

function LinkedInIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4V8h4v1.5A5.99 5.99 0 0 1 16 8z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

function XIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

interface ShareRowProps {
  url: string
  title: string
}

export function ShareRow({ url, title }: ShareRowProps) {
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const links = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      Icon: WhatsAppIcon,
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      Icon: FacebookIcon,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      Icon: LinkedInIcon,
    },
    {
      name: 'X (Twitter)',
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      Icon: XIcon,
    },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map(({ name, href, Icon }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${name}`}
          className="flex items-center justify-center w-9 h-9 rounded-full border transition-colors hover:bg-foreground/5"
          style={{ borderColor: gold.border }}
        >
          <Icon size={14} />
        </a>
      ))}
      <CopyLinkButton url={url} />
    </div>
  )
}
