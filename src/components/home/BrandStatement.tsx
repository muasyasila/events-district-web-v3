'use client'

import React, { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

function GoldRule({ className = '' }: { className?: string }) {
  return <div className={`h-px ${className}`} style={{ background: 'var(--gold-metallic)' }} />
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <GoldRule className="w-8 flex-shrink-0" />
      <span className="text-[10px] uppercase tracking-[0.35em]" style={{ color: 'var(--gold-light)' }}>
        {children}
      </span>
    </div>
  )
}

export default function BrandStatement() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-12%' })

  return (
    <section ref={ref} className="w-full bg-background py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
        >
          <SectionLabel>The Atelier</SectionLabel>
          
          <div className="max-w-4xl">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light leading-[1.1] text-foreground mb-6">
              We don't just decorate spaces -{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: 'var(--gold-metallic)', WebkitBackgroundClip: 'text' }}
              >
                we compose experiences.
              </span>
            </h2>
            
            <p className="text-base md:text-lg text-foreground/55 leading-relaxed max-w-2xl mb-8">
              Every event tells a story. Our role is to make that story unforgettable - 
              through intentional design, impeccable execution, and a commitment to 
              excellence that never wavers.
            </p>
            
            <div className="flex flex-wrap gap-6">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 group text-sm font-medium"
                style={{ color: 'var(--gold-light)' }}
              >
                <span className="underline underline-offset-4 group-hover:no-underline transition-all">
                  Discover our story
                </span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              
              <div className="flex gap-6 items-center">
                {[
                  { value: '500+', label: 'Events Delivered' },
                  { value: '10+', label: 'Years of Excellence' },
                  { value: '100%', label: 'Client Satisfaction' },
                ].map((stat, i) => (
                  <div key={i} className="text-center">
                    <div className="text-base font-bold" style={{ color: 'var(--gold-light)' }}>{stat.value}</div>
                    <div className="text-[10px] text-foreground/40">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}