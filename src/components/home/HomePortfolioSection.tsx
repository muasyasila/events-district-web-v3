import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { PortfolioImage } from '@/components/portfolio/PortfolioImage'
import type { PortfolioProjectWithDetails } from '@/types/portfolio'

export function HomePortfolioSection({ projects }: { projects: PortfolioProjectWithDetails[] }) {
  const featuredProjects = projects.slice(0, 3)

  if (featuredProjects.length === 0) return null

  return (
    <section
      aria-label="Featured portfolio projects"
      className="w-full border-y py-16 md:py-24"
      style={{ borderColor: 'var(--gold-border)' }}
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
              Selected work
            </p>
            <h2 className="mt-3 text-3xl font-light md:text-5xl">
              Events brought to <span className="italic text-[var(--gold-light)]">life.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-foreground/55">
              Explore a few celebrations we have designed. Open a project to see more details and
              enquire about that event.
            </p>
          </div>
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-foreground/55 transition-colors hover:text-foreground"
          >
            View full portfolio <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredProjects.map((project) => (
            <Link key={project.id} href={`/portfolio/${project.id}`} className="group min-w-0">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-foreground/5">
                {project.hero_image_url ? (
                  <PortfolioImage
                    src={project.hero_image_url}
                    alt={project.title}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    imageClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-foreground/40">
                    Image unavailable
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  {project.category?.name && (
                    <p className="mb-1 text-[9px] uppercase tracking-[0.25em] text-white/70">
                      {project.category.name}
                    </p>
                  )}
                  <h3 className="text-lg font-light text-white">{project.title}</h3>
                  {project.location && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-white/65">
                      <MapPin size={11} />
                      {project.location}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[9px] text-foreground/40">
                © Events District. No reproduction or reuse without written permission.
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[10px] font-medium uppercase tracking-widest text-foreground/70 transition-colors hover:text-foreground"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            Explore all projects <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  )
}
