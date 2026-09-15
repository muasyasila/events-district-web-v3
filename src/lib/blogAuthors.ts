// src/lib/blogAuthors.ts
// Single source of truth for the blog's "known writers" - the real team
// members from src/app/about/page.tsx, same photos/roles. Used by the admin
// editor's writer dropdown (src/app/admin/blog/[id]/page.tsx) and the public
// post page's author card / JSON-LD (src/app/blog/[slug]/page.tsx), so the
// two can't drift apart the way the old page-local AUTHOR_INFO map risked.
//
// A writer typed in via the admin's "Other" option isn't added here - their
// name/role/photo are stored per-post instead (author_role/author_photo_url
// columns), since they're not a standing member of the team.

export interface KnownWriter {
  name: string
  role: string | null
  photo: string | null
}

export const KNOWN_WRITERS: KnownWriter[] = [
  {
    name: 'Rodah Sila',
    role: 'Founder & Creative Director',
    photo: '/images/team/rodah-sila.webp',
  },
  {
    name: 'Curtis Muasya',
    role: 'Marketing, IT & Set Design',
    photo: '/images/team/curtis-muasya.webp',
  },
  {
    name: 'Lorraine Nthoki',
    role: 'Accounts & Finance',
    photo: '/images/team/lorraine-nthoki.webp',
  },
  { name: 'Events District Team', role: null, photo: null },
]

export function findKnownWriter(name: string): KnownWriter | undefined {
  return KNOWN_WRITERS.find((w) => w.name === name)
}

export function isKnownWriter(name: string): boolean {
  return findKnownWriter(name) !== undefined
}
