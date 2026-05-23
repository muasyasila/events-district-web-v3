'use client'

import React, { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

// Gold colors now use CSS variables - NO hardcoded values

const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Consultation',
    description: 'A 30-minute discovery call where we understand your vision, budget, and non-negotiables.',
    duration: '30 min',
  },
  {
    number: '02',
    title: 'Concept Design',
    description: 'We present a tailored moodboard and itemised proposal within 48 hours.',
    duration: '48 hrs',
  },
  {
    number: '03',
    title: 'Execution',
    description: 'Our team arrives early, sets up flawlessly, and stays until the last detail is perfect.',
    duration: 'Day-of',
  },
  {
    number: '04',
    title: 'You Celebrate',
    description: 'Walk into your event and feel exactly how you imagined — with nothing left to worry about.',
    duration: 'Your moment',
  },
]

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

export default function ProcessStrip() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-8%' })

  return (
    <div
      ref={ref}
      className="w-full py-16 md:py-20 border-y"
      style={{ borderColor: 'var(--gold-border)', background: 'var(--gold-glow)' }}
    >
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="mb-10 md:mb-12"
        >
          <SectionLabel>How it works</SectionLabel>
          <h2 className="text-2xl md:text-3xl font-light text-foreground">
            From first call to first dance —{' '}
            <span className="italic" style={{ color: 'var(--gold-light)' }}>four steps.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-4 relative">
          {PROCESS_STEPS.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 22 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: i * 0.12, ease: [0.19, 1, 0.22, 1] }}
              className="relative"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-black text-xs font-bold relative z-10 flex-shrink-0"
                  style={{ background: 'var(--gold-metallic)', boxShadow: `0 0 20px var(--gold-shadow)` }}
                >
                  {step.number}
                </div>
                <span className="text-[10px] uppercase tracking-wider hidden md:block" style={{ color: 'var(--gold-light)' }}>
                  {step.duration}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-foreground mb-1.5">{step.title}</h4>
              <p className="text-xs text-foreground/55 leading-relaxed">{step.description}</p>
              <div className="mt-2.5 text-[10px] uppercase tracking-wider md:hidden" style={{ color: 'var(--gold-light)' }}>
                {step.duration}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.55 }}
          className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-4"
        >
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest text-black"
            style={{ background: 'var(--gold-metallic)', boxShadow: `0 4px 20px var(--gold-shadow)` }}
          >
            Start with a free consultation
            <ArrowRight size={12} />
          </Link>
          <p className="text-xs text-foreground/40">No obligation · Response within 24 hours</p>
        </motion.div>
      </div>
    </div>
  )
}