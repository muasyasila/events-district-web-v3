'use client'

import React, { useState, useEffect } from 'react'
import { motion, useInView } from 'framer-motion'
import {
  Heart,
  Crown,
  Star,
  Users,
  Calendar,
  Award,
  ArrowRight,
  Quote,
  Coffee,
  Cake,
  PartyPopper,
  Briefcase,
  Building,
  Utensils,
  Gift,
  ChevronRight,
  Globe,
  Zap,
  Shield,
  Palette,
  Code,
  DollarSign,
  Clock,
  CheckCircle,
  TrendingUp,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// Company Stats
const COMPANY_STATS = [
  { value: '150+', label: 'Events Delivered', icon: Calendar },
  { value: '98%', label: 'Client Satisfaction', icon: Heart },
  { value: '10+', label: 'Years of Excellence', icon: Crown },
]

// Core Values
const CORE_VALUES = [
  {
    title: 'Excellence First',
    description:
      'We never compromise on quality. Every event is crafted with meticulous attention to detail.',
    icon: Crown,
  },
  {
    title: 'Authentic Connection',
    description: 'We listen deeply to understand your vision and bring it to life authentically.',
    icon: Heart,
  },
  {
    title: 'Creative Innovation',
    description: 'We push boundaries to create fresh, unforgettable experiences every time.',
    icon: Star,
  },
  {
    title: 'Flawless Execution',
    description: 'From concept to completion, we deliver with precision and care.',
    icon: Shield,
  },
]

// Journey Milestones - All cards will have consistent height
const JOURNEY_MILESTONES = [
  {
    year: '2015',
    title: 'The Beginning',
    description:
      'Shakeys Cakes & Events was born, bringing together passion for baking and event design.',
    icon: Cake,
  },
  {
    year: '2025',
    title: 'Events District Launches',
    description:
      "Events District emerged as a dedicated event design brand under Shakeys Cakes & Events, bringing fresh energy to Kenya's event scene.",
    icon: PartyPopper,
  },
  {
    year: 'Now',
    title: 'Today',
    description:
      'Shakeys Cakes & Events continues to serve clients with cakes and events, while Events District handles larger celebrations and luxury designs.',
    icon: Crown,
  },
]

// Team Members
const TEAM_MEMBERS = [
  {
    name: 'Rodah Sila',
    role: 'Founder & Creative Director',
    description:
      'The visionary behind Shakeys Cakes & Events and Events District. Rodah brings over a decade of creative direction, ensuring every event reflects excellence and heart. She makes all major decisions and is the soul of our brand.',
    image: '/images/team/rodah-sila.webp',
    icon: Crown,
    isFounder: true,
  },
  {
    name: 'Curtis Muasya',
    role: 'Marketing, IT & Set Design',
    description:
      'Curtis built Events District alongside Rodah, bringing expertise in marketing strategy, set design, and IT infrastructure. He is also deeply involved in decor with Rodah, ensuring every event looks stunning from concept to execution.',
    image: '/images/team/curtis-muasya.webp',
    icon: Code,
    isFounder: false,
  },
  {
    name: 'Lorraine Nthoki',
    role: 'Accounts & Finance',
    description:
      'Lorraine keeps our financial operations running smoothly. From budgeting to vendor payments, she ensures every event is financially sound and every client gets transparent pricing.',
    image: '/images/team/lorraine-nthoki.webp',
    icon: DollarSign,
    isFounder: false,
  },
]

function GoldRule({ className = '' }: { className?: string }) {
  return <div className={`h-px flex-shrink-0 ${className}`} style={{ background: gold.metallic }} />
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <GoldRule className="w-8" />
      <span className="text-[9px] uppercase tracking-[0.35em]" style={{ color: gold.light }}>
        {children}
      </span>
    </div>
  )
}

// Counter Animation Component
function Counter({
  value,
  suffix = '',
  delay = 0,
}: {
  value: number
  suffix?: string
  delay?: number
}) {
  const [count, setCount] = useState(0)
  const ref = React.useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  useEffect(() => {
    if (isInView) {
      const duration = 2000
      const steps = 60
      const increment = value / steps
      let current = 0
      let step = 0

      const timer = setTimeout(() => {
        const interval = setInterval(() => {
          step++
          current += increment
          if (step >= steps) {
            setCount(value)
            clearInterval(interval)
          } else {
            setCount(Math.floor(current))
          }
        }, duration / steps)
        return () => clearInterval(interval)
      }, delay)

      return () => clearTimeout(timer)
    }
  }, [isInView, value, delay])

  return (
    <div ref={ref} className="text-3xl md:text-4xl font-light" style={{ color: gold.light }}>
      {count}
      {suffix}
    </div>
  )
}

export default function AboutPage() {
  const [hoveredValue, setHoveredValue] = useState<string | null>(null)

  return (
    <main className="min-h-screen bg-background">
      {/* Gold Line */}
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-0 right-0 w-[40rem] h-[40rem] rounded-full opacity-30"
            style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
          />
          <div
            className="absolute bottom-0 left-0 w-[30rem] h-[30rem] rounded-full opacity-20"
            style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
          />
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="flex justify-center mb-6">
              <GoldRule className="w-12" />
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light text-foreground mb-4">
              Our{' '}
              <span className="italic" style={{ color: gold.light }}>
                story
              </span>
            </h1>
            <p className="text-foreground/60 text-base md:text-lg max-w-2xl mx-auto px-4">
              From a home kitchen in 2015 to Kenya's premier event design studio. A journey of
              passion, cake, and creativity.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 py-8 border-y"
          style={{ borderColor: gold.border }}
        >
          {COMPANY_STATS.map((stat, i) => {
            const Icon = stat.icon
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="text-center group"
                onMouseEnter={() => setHoveredValue(stat.label)}
                onMouseLeave={() => setHoveredValue(null)}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 transition-all duration-300 group-hover:scale-110"
                  style={{ background: gold.glow }}
                >
                  <Icon size={20} style={{ color: gold.light }} />
                </div>
                <Counter
                  value={parseInt(stat.value)}
                  suffix={stat.value.includes('+') ? '+' : '%'}
                  delay={i * 200}
                />
                <div className="text-[10px] uppercase tracking-wider text-foreground/40 mt-1">
                  {stat.label}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* The Story Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <SectionLabel>Our Journey</SectionLabel>
            <h2 className="text-2xl md:text-3xl font-light text-foreground mb-4">
              A story of passion,{' '}
              <span className="italic" style={{ color: gold.light }}>
                cake and creativity.
              </span>
            </h2>
            <div className="space-y-4 text-foreground/60 text-sm leading-relaxed">
              <p>
                <span className="font-medium text-foreground">Rodah Sila</span> founded{' '}
                <span className="font-medium text-foreground">Shakeys Cakes & Events</span> in 2015,
                driven by a lifelong love for baking and beautiful celebrations. What started as a
                home kitchen dream quickly grew, with clients falling in love with the care and
                attention to detail in every cake and event.
              </p>
              <p>
                For ten years, Shakeys Cakes & Events served clients faithfully, handling everything
                from intimate birthday cakes to full event planning. The business became known for
                its personal touch, delicious cakes, and beautiful celebrations.
              </p>
              <p>
                In 2025, <span className="font-medium text-foreground">Curtis Muasya</span> joined
                the vision, bringing expertise in marketing, set design, and IT. Together, they
                launched <span className="font-medium text-foreground">Events District</span> as a
                dedicated event design brand under Shakeys Cakes & Events, bringing fresh energy and
                modern design to Kenya's event scene.
              </p>
              <p>
                Today, Shakeys Cakes & Events continues to serve clients with cakes and events,
                while Events District handles larger celebrations, luxury weddings, and corporate
                galas. Both brands work in harmony, ensuring every client gets exactly what they
                need.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div
              className="relative rounded-2xl overflow-hidden border"
              style={{ borderColor: gold.border }}
            >
              <div className="aspect-[4/3] relative bg-gradient-to-br from-amber-900/20 to-amber-700/10 flex items-center justify-center">
                <div className="text-center p-8">
                  <Cake
                    size={48}
                    style={{ color: gold.light }}
                    className="mx-auto mb-4 opacity-50"
                  />
                  <p className="text-foreground/40 text-sm">2015</p>
                  <p className="text-foreground/60 text-xs mt-2">
                    The beginning of something beautiful
                  </p>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-black/60 backdrop-blur-sm border border-white/10">
                <p className="text-white text-xs leading-relaxed">
                  <span className="font-medium" style={{ color: gold.light }}>
                    2015 → Now
                  </span>
                  <br />
                  Over a decade of sweet traditions, now with a fresh new chapter.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Journey Timeline - Fixed equal height cards */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-12">
          <SectionLabel>Our Timeline</SectionLabel>
          <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2">
            Our journey so far
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {JOURNEY_MILESTONES.map((milestone, idx) => {
            const Icon = milestone.icon
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.15 }}
                className="group h-full"
              >
                <div
                  className="rounded-xl p-6 border text-center transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/30 h-full flex flex-col"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 flex-shrink-0"
                    style={{ background: gold.metallic }}
                  >
                    <Icon size={20} className="text-black" />
                  </div>
                  <div
                    className="text-sm font-bold mb-1 flex-shrink-0"
                    style={{ color: gold.light }}
                  >
                    {milestone.year}
                  </div>
                  <h3 className="text-base font-medium text-foreground mb-2 flex-shrink-0">
                    {milestone.title}
                  </h3>
                  <p className="text-xs text-foreground/50 leading-relaxed flex-1">
                    {milestone.description}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Team Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-12">
          <SectionLabel>The Team</SectionLabel>
          <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2">
            Meet the people behind the magic
          </h2>
          <p className="text-foreground/50 text-sm mt-3 max-w-2xl mx-auto">
            A dedicated team building something extraordinary together.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {TEAM_MEMBERS.map((member, idx) => {
            const Icon = member.icon
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="group h-full"
              >
                <div
                  className="rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-1 h-full flex flex-col"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <div className="relative h-64 overflow-hidden bg-gradient-to-br from-amber-900/20 to-amber-800/10 flex items-center justify-center flex-shrink-0">
                    {member.image ? (
                      <Image
                        src={member.image}
                        alt={member.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <Icon size={48} style={{ color: gold.light }} className="opacity-30" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    {member.isFounder && (
                      <div className="absolute top-4 right-4">
                        <span
                          className="text-[8px] px-2 py-1 rounded-full font-bold uppercase tracking-wider"
                          style={{ background: gold.metallic, color: 'black' }}
                        >
                          Founder
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Icon size={12} style={{ color: gold.light }} />
                        <span className="text-[9px] uppercase tracking-wider text-white/60">
                          {member.role}
                        </span>
                      </div>
                      <h3 className="text-xl font-light text-white mb-1">{member.name}</h3>
                    </div>
                  </div>
                  <div className="p-5 flex-1">
                    <p className="text-sm text-foreground/60 leading-relaxed">
                      {member.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Core Values */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-12">
          <SectionLabel>What We Believe</SectionLabel>
          <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2">Our core values</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CORE_VALUES.map((value, idx) => {
            const Icon = value.icon
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="group h-full"
              >
                <div
                  className="rounded-xl p-5 border text-center transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/30 h-full flex flex-col"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 transition-all duration-300 group-hover:scale-110 flex-shrink-0"
                    style={{ background: gold.metallic }}
                  >
                    <Icon size={18} className="text-black" />
                  </div>
                  <h3 className="text-sm font-medium text-foreground mb-2 flex-shrink-0">
                    {value.title}
                  </h3>
                  <p className="text-[10px] text-foreground/50 leading-relaxed flex-1">
                    {value.description}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* The Two Brands Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 md:py-20">
        <div
          className="rounded-2xl border p-8 md:p-12 text-center"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="max-w-3xl mx-auto">
            <SectionLabel>One Family, Two Brands</SectionLabel>
            <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2 mb-6">
              Shakeys Cakes & Events <span className="text-foreground/40">+</span> Events District
            </h2>
            <p className="text-foreground/60 text-sm leading-relaxed mb-6">
              Shakeys Cakes & Events has been serving clients since 2015, offering cakes and event
              planning with a personal touch. In 2025, we launched Events District as a dedicated
              event design brand under Shakeys, bringing fresh energy and modern design to larger
              celebrations, luxury weddings, and corporate galas.
            </p>
            <p className="text-foreground/50 text-xs">
              Both brands work in harmony, ensuring every client gets exactly what they need.
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <section
        className="relative overflow-hidden py-16 md:py-20 border-t"
        style={{ borderColor: gold.border }}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-xl md:text-2xl lg:text-3xl font-light text-foreground mb-3 md:mb-4">
              Ready to create your{' '}
              <span className="italic" style={{ color: gold.light }}>
                story?
              </span>
            </h2>
            <p className="text-foreground/50 text-xs md:text-sm mb-6 md:mb-8 max-w-md mx-auto px-4">
              Whether it's a wedding, corporate event, or intimate celebration, we're here to help.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center px-4">
              <Link
                href="/contact"
                className="px-6 md:px-8 py-2.5 md:py-3 rounded-full text-[9px] md:text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 text-center"
                style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
              >
                Start a Conversation
              </Link>
              <Link
                href="/portfolio"
                className="px-6 md:px-8 py-2.5 md:py-3 rounded-full text-[9px] md:text-[10px] uppercase tracking-widest border transition-all hover:bg-foreground/5 text-center"
                style={{ borderColor: gold.border }}
              >
                View Our Work
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  )
}
