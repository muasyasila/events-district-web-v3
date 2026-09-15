// src/app/admin/blog/_components/slug.ts
// Kebab-case slug generation for blog posts. Used both to auto-derive a slug
// from the title as the admin types (until they manually touch the slug
// field - see [id]/page.tsx) and to normalize whatever ends up in the slug
// field right before save, so stray spacing/casing/punctuation never reaches
// Supabase.

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
