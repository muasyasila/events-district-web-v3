'use client'

import React, { useState, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

// Gold colors now use CSS variables - NO hardcoded values
// The gold object below is kept for structure but uses CSS variables
// Do NOT delete - preserves your code structure

function GoldRule({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-px flex-shrink-0 ${className}`}
      style={{ background: 'var(--gold-metallic)' }}
    />
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <span
        className="text-[10px] uppercase tracking-[0.35em]"
        style={{ color: 'var(--gold-light)' }}
      >
        {children}
      </span>
    </div>
  )
}

function ShowcaseImage({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  return (
    <>
      {!isLoaded && !hasError && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-foreground/5 via-foreground/10 to-foreground/5"
        />
      )}
      {hasError ? (
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/5 text-xs text-foreground/40">
          Image unavailable
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            setIsLoaded(true)
            setHasError(true)
          }}
          className={`object-cover transition-[opacity,transform] duration-300 group-hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </>
  )
}

// Hardcoded event types data - preserving your exact data
const EVENT_TYPES = [
  {
    tag: '01',
    category: 'Romance',
    title: 'Weddings & Ceremonies',
    description:
      'Where two souls become one story. We design the backdrop to your most important chapter, from ceremony arches to reception tablescapes that leave guests speechless.',
    img: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
    tags: ['Ceremony Arches', 'Aisle Styling', 'Reception Décor'],
    href: '/quote',
    cta: 'Get Wedding Quote',
    available: true,
  },
  {
    tag: '02',
    category: 'Celebrations',
    title: 'Birthdays & Milestones',
    description:
      'Turning points deserve monuments. We transform ordinary venues into immersive worlds that mark the moments worth remembering for a lifetime.',
    img: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800&h=600&fit=crop',
    tags: ['Milestone Birthdays', 'Themed Parties', 'Surprise Events'],
    href: '/contact',
    cta: 'Enquire Now',
    available: false,
  },
  {
    tag: '03',
    category: 'Corporate',
    title: 'Galas & Brand Events',
    description:
      'Your brand is a living entity. We give it physical form, staging environments that communicate authority, elegance, and intent to every guest in the room.',
    img: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&h=600&fit=crop',
    tags: ['Gala Dinners', 'Product Launches', 'Award Ceremonies'],
    href: '/contact',
    cta: 'Enquire Now',
    available: false,
  },
]

export default function EventShowcase() {
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-12%' })

  return (
    <div ref={ref} className="w-full bg-background py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
          className="mb-12 md:mb-16"
        >
          <SectionLabel>What we do</SectionLabel>
          <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-end">
            <h2 className="min-w-0 text-balance text-4xl md:text-5xl lg:text-6xl font-light leading-[1.08] text-foreground">
              Every event has a{' '}
              <span
                className="italic font-normal bg-clip-text text-transparent"
                style={{ backgroundImage: 'var(--gold-metallic)', WebkitBackgroundClip: 'text' }}
              >
                soul.
              </span>
              <br />
              We give it form.
            </h2>
            <p className="min-w-0 text-foreground/55 text-base md:text-lg leading-relaxed max-w-md">
              From intimate proposals to 1,000-guest galas, we curate spaces that feel inevitable,
              like they could only ever have existed exactly this way.
            </p>
          </div>
        </motion.div>

        {/* Mobile: pill tabs */}
        <div
          className="flex md:hidden gap-2 mb-6 overflow-x-auto pb-2"
          style={{ scrollbarWidth: 'none' }}
        >
          {EVENT_TYPES.map((e, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className="flex-none px-4 py-1.5 rounded-full text-xs font-medium border transition-all duration-300"
              style={{
                background: active === i ? 'var(--gold-metallic)' : 'transparent',
                borderColor: active === i ? 'var(--gold-light)' : 'var(--gold-border)',
                color: active === i ? 'black' : undefined,
              }}
            >
              {e.category}
            </button>
          ))}
        </div>

        {/* Desktop: sidebar + content */}
        <div className="hidden md:grid grid-cols-[200px_1fr] lg:grid-cols-[220px_1fr] gap-10 lg:gap-16 items-start">
          {/* Left tabs */}
          <div className="sticky top-24 space-y-1">
            {EVENT_TYPES.map((e, i) => (
              <button key={i} onClick={() => setActive(i)} className="w-full text-left group">
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 ${
                    active === i ? 'bg-foreground/5' : 'hover:bg-foreground/3'
                  }`}
                >
                  <span
                    className="text-[10px] font-mono flex-shrink-0 transition-colors"
                    style={{ color: active === i ? 'var(--gold-light)' : undefined }}
                  >
                    {e.tag}
                  </span>
                  <span
                    className={`text-sm font-medium transition-colors ${
                      active === i
                        ? 'text-foreground'
                        : 'text-foreground/45 group-hover:text-foreground/75'
                    }`}
                  >
                    {e.category}
                  </span>
                  {active === i && (
                    <motion.div
                      layoutId="tab-dot"
                      className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: 'var(--gold-light)' }}
                    />
                  )}
                </div>
              </button>
            ))}
            <div className="pt-5 px-4">
              <GoldRule className="mb-4" />
              <p className="text-[10px] text-foreground/35 leading-relaxed">
                Wedding décor comes with instant online quote. All other services by custom
                consultation.
              </p>
            </div>
          </div>

          {/* Right panel with Image optimization */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
              className="grid grid-cols-2 gap-6 lg:gap-10 items-center"
            >
              <div className="relative overflow-hidden rounded-lg aspect-[4/3] group">
                <ShowcaseImage
                  key={EVENT_TYPES[active].img}
                  src={EVENT_TYPES[active].img}
                  alt={EVENT_TYPES[active].title}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div
                  className="absolute top-4 left-4 text-[9px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider z-10 text-black"
                  style={{ background: 'var(--gold-metallic)' }}
                >
                  {EVENT_TYPES[active].category}
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <span
                  className="text-[10px] font-mono mb-3 block"
                  style={{ color: 'var(--gold-light)' }}
                >
                  {EVENT_TYPES[active].tag}
                </span>
                <h3 className="text-2xl lg:text-3xl font-light text-foreground mb-4 leading-tight">
                  {EVENT_TYPES[active].title}
                </h3>
                <p className="text-sm text-foreground/60 leading-relaxed mb-5">
                  {EVENT_TYPES[active].description}
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {EVENT_TYPES[active].tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] px-3 py-1 rounded-full border"
                      style={{ borderColor: 'var(--gold-border)', color: 'var(--gold-light)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <Link
                  href={EVENT_TYPES[active].href}
                  className="inline-flex items-center gap-2 group/cta w-fit"
                >
                  <span
                    className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-black transition-shadow duration-300"
                    style={{
                      background: 'var(--gold-metallic)',
                      boxShadow: `0 4px 16px var(--gold-shadow)`,
                    }}
                  >
                    {EVENT_TYPES[active].cta}
                  </span>
                  <ArrowRight
                    size={13}
                    className="text-foreground/40 group-hover/cta:translate-x-1 transition-transform"
                  />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile card */}
        <div className="md:hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.35 }}
            >
              <div className="relative overflow-hidden rounded-xl aspect-[16/10] mb-5">
                <ShowcaseImage
                  key={EVENT_TYPES[active].img}
                  src={EVENT_TYPES[active].img}
                  alt={EVENT_TYPES[active].title}
                  sizes="100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
              <h3 className="text-2xl font-light text-foreground mb-3">
                {EVENT_TYPES[active].title}
              </h3>
              <p className="text-sm text-foreground/60 leading-relaxed mb-4">
                {EVENT_TYPES[active].description}
              </p>
              <div className="flex flex-wrap gap-2 mb-5">
                {EVENT_TYPES[active].tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] px-3 py-1 rounded-full border"
                    style={{ borderColor: 'var(--gold-border)', color: 'var(--gold-light)' }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <Link
                href={EVENT_TYPES[active].href}
                className="block w-full py-3 text-center text-xs font-bold uppercase tracking-widest rounded-full text-black"
                style={{ background: 'var(--gold-metallic)' }}
              >
                {EVENT_TYPES[active].cta}
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/portfolio"
            aria-label="View more Events District portfolio projects"
            className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[10px] font-medium uppercase tracking-widest text-foreground/70 transition-colors hover:text-foreground"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            View More
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  )
}
