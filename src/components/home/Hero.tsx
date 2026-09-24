'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from 'next-themes'
import { getImageProps } from 'next/image'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Calculator, Package, Zap, Shield, Truck, MessageCircle } from 'lucide-react'
import type { HomepageTestimonialsData } from '@/lib/data'

// Premium Gold Color Palette - Now uses CSS variables
const goldColors = {
  light: 'var(--gold-light)',
  dark: 'var(--gold-dark)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// SLIDE DATA - Updated with Marketing-Focused Copy
const SLIDE_DATA = [
  {
    id: 1,
    tagline: 'Event Design, Nairobi, Kenya',
    title: 'Plan Your Event.',
    subtitle: 'Effortlessly.',
    description:
      'Design your perfect event with our instant quote tool. Choose what you want, see pricing in real-time, and book with confidence.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    desktopImage: '/images/hero/desktop/dslide1.webp',
    tabletImage: '/images/hero/desktop/dslide1.webp',
    mobileImage: '/images/hero/mobile/mslide1.webp',
    features: [
      { icon: Zap, label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { icon: Shield, label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { icon: Truck, label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '10+', label: 'Years Experience' },
      { value: '150+', label: 'Events Delivered' },
      { value: '30+', label: 'Event Types' },
    ],
  },
  {
    id: 2,
    tagline: 'Plan Your Event in Minutes',
    title: 'Build Your Own',
    subtitle: 'Quote in 2 Minutes.',
    description:
      'Choose exactly what you want. Adjust quantities. See your price change in real time. No emails, no waiting, just instant, transparent event pricing.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    desktopImage: '/images/hero/desktop/dslide2.webp',
    tabletImage: '/images/hero/desktop/dslide2.webp',
    mobileImage: '/images/hero/mobile/mslide2.webp',
    features: [
      { icon: Zap, label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { icon: Shield, label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { icon: Truck, label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
  },
  {
    id: 3,
    tagline: 'Live Pricing, No Surprises',
    title: 'Packages That',
    subtitle: 'Fit Your Budget.',
    description:
      'Choose from Essential, Signature, or Luxury tiers. Adjust guest count and see your exact price update instantly. No hidden fees, no fine print.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    desktopImage: '/images/hero/desktop/birthdayhorizontal.webp',
    tabletImage: '/images/hero/desktop/birthdayhorizontal.webp',
    mobileImage: '/images/hero/mobile/birthdayvertical.webp',
    features: [
      { icon: Zap, label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { icon: Shield, label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { icon: Truck, label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
  },
  {
    id: 4,
    tagline: 'Designed by You, Delivered by Us',
    title: '30+ Event Types.',
    subtitle: 'One Platform.',
    description:
      'Weddings, corporate galas, graduations, birthdays, picnics, and more. Build your perfect event with our online tool, then let us handle the execution.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    desktopImage: '/images/hero/desktop/jphorizontal.webp',
    tabletImage: '/images/hero/desktop/jphorizontal.webp',
    mobileImage: '/images/hero/mobile/jpvertical.webp',
    features: [
      { icon: Zap, label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { icon: Shield, label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { icon: Truck, label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
  },
]

// TESTIMONIALS
const TESTIMONIALS = [
  {
    name: 'Janet Muthoka',
    role: 'Wedding',
    avatar: '/images/testimonials/avatar1.webp',
    rating: 5,
  },
  {
    name: 'Benjamin Otieno',
    role: 'Corporate Gala',
    avatar: '/images/testimonials/avatar2.webp',
    rating: 5,
  },
  { name: 'Ann Wanjau', role: 'Birthday', avatar: '/images/testimonials/avatar3.webp', rating: 5 },
]

// Responsive Image Component
function ResponsiveHeroImage({
  slide,
  className,
  priority = false,
}: {
  slide: (typeof SLIDE_DATA)[0]
  isActive: boolean
  className?: string
  priority?: boolean
}) {
  const [imageLoaded, setImageLoaded] = useState(false)

  const {
    props: { srcSet: mobileSrcSet },
  } = getImageProps({
    alt: slide.title,
    src: slide.mobileImage,
    width: 800,
    height: 1200,
    sizes: '100vw',
  })

  const {
    props: { ...imgProps },
  } = getImageProps({
    alt: slide.title,
    src: slide.desktopImage,
    width: 1920,
    height: 1080,
    sizes: '50vw',
  })

  return (
    <div className={`relative ${className}`}>
      <picture>
        <source media="(max-width: 768px)" srcSet={mobileSrcSet} />
        <img
          {...imgProps}
          alt={slide.title}
          className="w-full h-full object-cover transition-opacity duration-500"
          style={{ opacity: imageLoaded ? 1 : 0 }}
          ref={(node) => {
            if (node?.complete) setImageLoaded(true)
          }}
          onLoad={() => setImageLoaded(true)}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
      </picture>
    </div>
  )
}

// MAIN HERO COMPONENT
interface HeroProps {
  testimonialData?: HomepageTestimonialsData
  heroImageOverrides?: Array<{
    slot: number
    tagline: string
    title: string
    subtitle: string
    description: string
    ctaText: string
    ctaLink: string
    secondaryCta: string
    secondaryLink: string
    tertiaryCta: string
    tertiaryLink: string
    features: Array<{ label: string; description: string }>
    stats: Array<{ value: string; label: string }>
    desktopImage: string
    mobileImage: string
    altText: string
  }>
}

export default function Hero({ heroImageOverrides = [], testimonialData }: HeroProps) {
  const { theme, resolvedTheme } = useTheme()
  const isDark = theme === 'dark' || resolvedTheme === 'dark'
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const [autoplayProgress, setAutoplayProgress] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [particles, setParticles] = useState<
    Array<{ left: string; top: string; delay: number; duration: number }>
  >([])
  const touchStartX = useRef<number>(0)
  const touchEndX = useRef<number>(0)
  const autoplayTimeoutRef = useRef<number | null>(null)
  const autoplayProgressRef = useRef(0)
  const heroTestimonials = testimonialData?.testimonials.length
    ? testimonialData.testimonials.map((testimonial) => ({
        name: testimonial.name,
        role: testimonial.category || testimonial.role,
        avatar: testimonial.avatar,
        rating: testimonial.rating,
      }))
    : TESTIMONIALS
  const heroRating = testimonialData?.settings.ratingValue || '4.9'
  const heroRatingDescription =
    testimonialData?.settings.ratingDescription || 'From 150+ happy clients'

  const slides = SLIDE_DATA.map((slide) => {
    const override = heroImageOverrides.find((item) => item.slot === slide.id)
    return override
      ? {
          ...slide,
          tagline: override.tagline || slide.tagline,
          title: override.title || slide.title,
          subtitle: override.subtitle || slide.subtitle,
          description: override.description || slide.description,
          ctaText: override.ctaText || slide.ctaText,
          ctaLink: override.ctaLink || slide.ctaLink,
          secondaryCta: override.secondaryCta || slide.secondaryCta,
          secondaryLink: override.secondaryLink || slide.secondaryLink,
          tertiaryCta: override.tertiaryCta || slide.tertiaryCta,
          tertiaryLink: override.tertiaryLink || slide.tertiaryLink,
          features: override.features?.length
            ? slide.features.map((feature, index) => ({
                ...feature,
                ...override.features[index],
              }))
            : slide.features,
          stats: override.stats?.length
            ? slide.stats.map((stat, index) => ({
                ...stat,
                ...override.stats[index],
              }))
            : slide.stats,
          desktopImage: override.desktopImage,
          tabletImage: override.desktopImage,
          mobileImage: override.mobileImage,
        }
      : slide
  })

  // Generate particles - using a ref to avoid setState in effect
  const particlesGenerated = useRef(false)

  useEffect(() => {
    // Only generate particles once
    if (!particlesGenerated.current) {
      particlesGenerated.current = true
      const newParticles = Array(50)
        .fill(null)
        .map(() => ({
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          delay: Math.random() * 5,
          duration: 3 + Math.random() * 4,
        }))
      setParticles(newParticles)
      setMounted(true)
    }
  }, [])

  const nextSlide = useCallback(() => {
    if (slides.length === 0) return
    setSelectedIndex((prev) => (prev + 1) % slides.length)
    autoplayProgressRef.current = 0
    setAutoplayProgress(0)
    setIsAutoPlaying(true)
  }, [slides.length])

  const prevSlide = useCallback(() => {
    if (slides.length === 0) return
    setSelectedIndex((prev) => (prev - 1 + slides.length) % slides.length)
    autoplayProgressRef.current = 0
    setAutoplayProgress(0)
    setIsAutoPlaying(true)
  }, [slides.length])

  useEffect(() => {
    if (!isAutoPlaying || slides.length === 0) return

    let animationFrame = 0
    let startTime: number | null = null

    const tick = (timestamp: number) => {
      if (startTime === null) {
        const offsetMs = (autoplayProgressRef.current / 100) * 8000
        startTime = timestamp - offsetMs
      }

      const elapsed = timestamp - startTime
      const percentage = Math.min((elapsed / 8000) * 100, 100)

      autoplayProgressRef.current = percentage
      setAutoplayProgress(percentage)

      if (percentage >= 100) {
        setSelectedIndex((prev) => (prev + 1) % slides.length)
        autoplayProgressRef.current = 0
        setAutoplayProgress(0)
        return
      }

      animationFrame = window.requestAnimationFrame(tick)
    }

    animationFrame = window.requestAnimationFrame(tick)

    return () => window.cancelAnimationFrame(animationFrame)
  }, [isAutoPlaying, selectedIndex, slides.length])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (slides.length === 0) return
      if (e.key === 'ArrowLeft') {
        prevSlide()
      } else if (e.key === 'ArrowRight') {
        nextSlide()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [prevSlide, nextSlide])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    touchEndX.current = e.changedTouches[0].clientX
    const swipeDistance = touchStartX.current - touchEndX.current

    if (Math.abs(swipeDistance) > 50) {
      if (swipeDistance > 0) {
        nextSlide()
      } else {
        prevSlide()
      }
    }
  }

  const handleMouseEnter = () => setIsAutoPlaying(false)
  const handleMouseLeave = () => setIsAutoPlaying(true)

  const selectSlide = (index: number) => {
    setSelectedIndex(index)
    autoplayProgressRef.current = 0
    setAutoplayProgress(0)
    setIsAutoPlaying(true)
  }

  const currentSlide = slides[selectedIndex]

  return (
    <section
      className="relative h-[calc(100dvh-64px)] w-full overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            isDark
              ? 'bg-gradient-to-br from-black via-zinc-900 to-black'
              : 'bg-gradient-to-br from-white via-zinc-50 to-white'
          }`}
        />

        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/4 -left-1/4 w-[50rem] h-[50rem] rounded-full"
          style={{
            background: `radial-gradient(circle, ${goldColors.shadow} 0%, transparent 70%)`,
          }}
        />
        <motion.div
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-1/4 -right-1/4 w-[50rem] h-[50rem] rounded-full"
          style={{
            background: `radial-gradient(circle, ${goldColors.shadow} 0%, transparent 70%)`,
          }}
        />

        {mounted &&
          particles.map((particle, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full"
              style={{
                background: goldColors.metallic,
                left: particle.left,
                top: particle.top,
              }}
              animate={{ y: [0, -30, 0], opacity: [0, 1, 0] }}
              transition={{ duration: particle.duration, repeat: Infinity, delay: particle.delay }}
            />
          ))}
      </div>

      {/* MOBILE LAYOUT */}
      <div className="relative z-10 flex h-full flex-col md:hidden">
        <div className="relative aspect-square w-full shrink-0 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={`mobile-bg-${selectedIndex}`}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
              className="absolute inset-0"
            >
              <ResponsiveHeroImage
                slide={currentSlide}
                isActive={true}
                priority={selectedIndex === 0}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/10" />
              <div className="absolute inset-x-5 bottom-5">
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                >
                  <span
                    className="text-[9px] uppercase tracking-[0.22em]"
                    style={{ color: goldColors.light }}
                  >
                    {currentSlide.tagline}
                  </span>
                  <AnimatePresence mode="wait">
                    <motion.h1
                      key={`m-title-${selectedIndex}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                      className="mt-1 text-2xl font-light leading-tight text-white"
                    >
                      {currentSlide.title}{' '}
                      <span
                        className="bg-clip-text text-transparent"
                        style={{
                          backgroundImage: goldColors.metallic,
                          WebkitBackgroundClip: 'text',
                        }}
                      >
                        {currentSlide.subtitle}
                      </span>
                    </motion.h1>
                  </AnimatePresence>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative z-20 flex min-h-0 flex-1 flex-col overflow-hidden bg-background px-4 pb-2 pt-3 text-foreground">
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="space-y-2">
              <AnimatePresence mode="wait">
                <motion.p
                  key={`m-desc-${selectedIndex}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="max-w-xl text-[13px] leading-5 text-foreground/70"
                >
                  {currentSlide.description}
                </motion.p>
              </AnimatePresence>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <Link
                  href={currentSlide.ctaLink}
                  className="col-span-2 flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-[11px] font-bold text-black"
                  style={{
                    background: goldColors.metallic,
                    boxShadow: `0 0 16px ${goldColors.shadow}`,
                  }}
                >
                  {currentSlide.ctaText}
                </Link>
                <Link
                  href={currentSlide.secondaryLink}
                  className="flex min-h-9 items-center justify-center rounded-full border border-foreground/30 px-3 py-2 text-center text-[10px] font-medium text-foreground"
                >
                  {currentSlide.secondaryCta}
                </Link>
                <Link
                  href={currentSlide.tertiaryLink}
                  className="flex min-h-9 items-center justify-center rounded-full border border-foreground/20 px-3 py-2 text-center text-[10px] font-medium text-foreground"
                >
                  {currentSlide.tertiaryCta}
                </Link>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-1.5">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => selectSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className="flex min-h-4 items-center focus:outline-none"
                    >
                      <div
                        className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${selectedIndex === idx ? 'w-10' : 'w-2'}`}
                        style={{
                          background:
                            selectedIndex === idx ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.25)',
                        }}
                      >
                        {selectedIndex === idx && (
                          <motion.div
                            animate={{ width: `${autoplayProgress}%` }}
                            transition={{ duration: 0.12, ease: 'linear' }}
                            className="absolute inset-y-0 left-0 rounded-full"
                            style={{
                              width: `${autoplayProgress}%`,
                              background: goldColors.metallic,
                            }}
                          />
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex -space-x-1.5">
                    {heroTestimonials.slice(0, 3).map((t, i) => (
                      <Image
                        key={i}
                        src={t.avatar}
                        alt={t.name}
                        width={20}
                        height={20}
                        className="h-5 w-5 rounded-full border border-foreground/30 object-cover"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <span className="text-[11px] font-bold" style={{ color: goldColors.light }}>
                      {heroRating}
                    </span>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <svg
                          key={i}
                          className="h-2 w-2 fill-current"
                          style={{ color: goldColors.light }}
                          viewBox="0 0 20 20"
                        >
                          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats row - mobile */}
              <div className="flex items-center justify-between border-t border-foreground/10 pt-2">
                <div className="flex w-full justify-between gap-3">
                  {currentSlide.stats.map((stat, i) => (
                    <div key={i} className="text-center">
                      <div className="text-xs font-bold" style={{ color: goldColors.light }}>
                        {stat.value}
                      </div>
                      <div className="whitespace-nowrap text-[8px] leading-3 text-foreground/50">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Discover More */}
            <div className="mt-auto flex items-center justify-center border-t border-foreground/10 pt-1">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex cursor-pointer flex-col items-center gap-0.5"
                onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
              >
                <span className="text-[8px] uppercase tracking-[0.2em] text-foreground/50">
                  Discover More
                </span>
                <motion.div
                  animate={{ y: [0, 5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-1.5 w-[1px]"
                  style={{ background: goldColors.metallic }}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* TABLET + DESKTOP LAYOUT (md+) */}
      <div
        className="hidden md:flex relative z-10 h-full flex-col"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div className="flex-1 container mx-auto px-6 lg:px-8 grid md:grid-cols-2 lg:grid-cols-2 gap-6 lg:gap-10 items-center h-full py-6 lg:py-8">
          {/* LEFT: Content */}
          <div className="flex flex-col justify-center space-y-3 lg:space-y-4">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span
                className="text-xs tracking-[0.3em] uppercase truncate"
                style={{ color: goldColors.light }}
              >
                {currentSlide.tagline}
              </span>
            </motion.div>

            <div>
              <AnimatePresence mode="wait">
                <motion.h1
                  key={`title-${selectedIndex}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -30 }}
                  transition={{ duration: 0.6 }}
                  className={`font-light tracking-tight leading-[1.1] ${isDark ? 'text-white' : 'text-black'}`}
                  style={{ fontSize: 'clamp(2.5rem, 5vw, 5rem)' }}
                >
                  {currentSlide.title}
                  <br />
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: goldColors.metallic, WebkitBackgroundClip: 'text' }}
                  >
                    {currentSlide.subtitle}
                  </span>
                </motion.h1>
              </AnimatePresence>
            </div>

            <AnimatePresence mode="wait">
              <motion.p
                key={`desc-${selectedIndex}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className={`text-sm lg:text-base max-w-md leading-relaxed ${isDark ? 'text-white/60' : 'text-black/60'}`}
              >
                {currentSlide.description}
              </motion.p>
            </AnimatePresence>

            {/* UNIFIED CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex flex-wrap gap-3 pt-2"
            >
              <Link
                href={currentSlide.ctaLink}
                className="group relative px-6 py-3 rounded-full overflow-hidden text-sm font-bold text-black transition-all duration-300 hover:scale-105 hover:shadow-xl"
                style={{
                  background: goldColors.metallic,
                  boxShadow: `0 4px 24px ${goldColors.shadow}`,
                }}
              >
                <span className="relative z-10 flex items-center gap-2">
                  <Calculator size={16} />
                  {currentSlide.ctaText}
                  <ArrowRight
                    size={16}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </span>
                <motion.div
                  className="absolute inset-0 bg-white"
                  initial={{ x: '100%' }}
                  whileHover={{ x: 0 }}
                  transition={{ duration: 0.3 }}
                />
              </Link>

              <Link
                href={currentSlide.secondaryLink}
                className={`flex items-center gap-2 px-6 py-3 rounded-full border-2 text-center transition-all duration-300 text-sm hover:bg-foreground/5 ${
                  isDark
                    ? 'border-white/20 text-white hover:border-amber-500/50'
                    : 'border-black/20 text-black hover:border-amber-500/50'
                }`}
              >
                <Package size={16} />
                {currentSlide.secondaryCta}
              </Link>

              <Link
                href={currentSlide.tertiaryLink}
                className={`flex items-center gap-2 px-6 py-3 rounded-full border-2 text-center transition-all duration-300 text-sm hover:bg-foreground/5 ${
                  isDark
                    ? 'border-white/15 text-white/70 hover:text-white hover:border-amber-500/50'
                    : 'border-black/15 text-black/70 hover:text-black hover:border-amber-500/50'
                }`}
              >
                <MessageCircle size={16} />
                {currentSlide.tertiaryCta}
              </Link>
            </motion.div>

            {/* FEATURES - Single Line with Icons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="flex flex-wrap items-center gap-x-5 gap-y-1"
            >
              {currentSlide.features.map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="flex items-center gap-1.5"
                >
                  <feature.icon
                    size={13}
                    style={{ color: goldColors.light }}
                    className="flex-shrink-0"
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-foreground/80 whitespace-nowrap">
                      {feature.label}
                    </span>
                    <span className="text-[8px] text-foreground/35 whitespace-nowrap">
                      {feature.description}
                    </span>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="pt-2"
            >
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex -space-x-2">
                  {heroTestimonials.map((t, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      className="relative group"
                    >
                      <Image
                        src={t.avatar}
                        alt={t.name}
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover"
                        style={{
                          boxShadow: `0 0 0 2px ${goldColors.light}`,
                          border: `2px solid ${isDark ? 'black' : 'white'}`,
                        }}
                      />
                    </motion.div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-bold" style={{ color: goldColors.light }}>
                      {heroRating}
                    </span>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <svg
                          key={i}
                          className="w-3 h-3 fill-current"
                          style={{ color: goldColors.light }}
                          viewBox="0 0 20 20"
                        >
                          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                  <p className={`text-xs ${isDark ? 'text-white/40' : 'text-black/40'}`}>
                    {heroRatingDescription}
                  </p>
                </div>

                <div
                  className={`hidden lg:flex gap-4 ml-2 pl-4 border-l ${isDark ? 'border-white/10' : 'border-black/10'}`}
                >
                  {currentSlide.stats.map((stat, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="text-center"
                    >
                      <div className="text-base font-bold" style={{ color: goldColors.light }}>
                        {stat.value}
                      </div>
                      <div className={`text-xs ${isDark ? 'text-white/40' : 'text-black/40'}`}>
                        {stat.label}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* RIGHT: Carousel */}
          <div className="relative flex flex-col justify-center">
            <div className="relative">
              <motion.div
                animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.7, 0.5] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -inset-4 lg:-inset-6 rounded-2xl blur-2xl"
                style={{ background: goldColors.shadow }}
              />

              <div
                className="relative rounded-xl overflow-hidden shadow-2xl cursor-pointer group"
                style={{ boxShadow: `0 20px 40px ${goldColors.shadow}` }}
                onMouseEnter={() => setIsAutoPlaying(false)}
                onMouseLeave={() => setIsAutoPlaying(true)}
              >
                <div className="aspect-[16/9] md:aspect-[4/3] lg:aspect-[16/9] relative">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedIndex}
                      initial={{ opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.8, ease: 'easeInOut' }}
                      className="absolute inset-0"
                    >
                      <ResponsiveHeroImage
                        slide={currentSlide}
                        isActive={true}
                        priority={selectedIndex === 0}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute inset-0 rounded-xl border border-transparent group-hover:border-amber-500/50 transition-all duration-500" />
                    </motion.div>
                  </AnimatePresence>

                  <div className="absolute inset-0 flex flex-col justify-end p-4">
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.3 }}
                    >
                      <span
                        className="mb-1 block text-xs tracking-wider uppercase"
                        style={{ color: goldColors.light }}
                      >
                        {currentSlide.tagline}
                      </span>
                      <h3 className="text-base font-light text-white">
                        {currentSlide.title} {currentSlide.subtitle}
                      </h3>
                    </motion.div>
                  </div>

                  {/* Navigation Dots */}
                  <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                    {SLIDE_DATA.map((_, idx) => {
                      const isActive = selectedIndex === idx

                      return (
                        <button
                          key={idx}
                          onClick={() => selectSlide(idx)}
                          className="focus:outline-none group/dot"
                          aria-label={`Go to slide ${idx + 1}`}
                        >
                          <div
                            className="relative overflow-hidden rounded-full transition-all duration-300"
                            style={{
                              width: isActive ? 42 : 8,
                              height: 8,
                              background: isActive
                                ? 'rgba(255,255,255,0.12)'
                                : 'rgba(255,255,255,0.25)',
                              boxShadow: isActive ? `0 0 18px rgba(212, 175, 55, 0.35)` : 'none',
                            }}
                          >
                            {isActive && (
                              <motion.div
                                animate={{ width: `${autoplayProgress}%` }}
                                transition={{ duration: 0.12, ease: 'linear' }}
                                className="absolute inset-y-0 left-0 rounded-full"
                                style={{
                                  background:
                                    'linear-gradient(90deg, #f9e7aa 0%, #f0d57a 18%, #d4af37 38%, #f5e5a3 65%, #b8841f 100%)',
                                  boxShadow: '0 0 16px rgba(212, 175, 55, 0.7)',
                                }}
                              />
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Thumbnails */}
              <div className="flex justify-center gap-2 mt-4">
                {slides.map((slide, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedIndex(idx)
                      autoplayProgressRef.current = 0
                      setAutoplayProgress(0)
                      setIsAutoPlaying(true)
                    }}
                    className="focus:outline-none"
                  >
                    <motion.div
                      animate={{
                        width: selectedIndex === idx ? 44 : 36,
                        height: selectedIndex === idx ? 44 : 36,
                      }}
                      className="relative rounded-lg overflow-hidden transition-all duration-300"
                      style={{
                        border:
                          selectedIndex === idx
                            ? `2px solid ${goldColors.light}`
                            : '2px solid transparent',
                        boxShadow: selectedIndex === idx ? `0 0 12px ${goldColors.light}` : 'none',
                      }}
                    >
                      <Image
                        src={slide.desktopImage}
                        alt={slide.title}
                        width={44}
                        height={44}
                        className="w-full h-full object-cover"
                      />
                      {selectedIndex === idx && (
                        <motion.div
                          layoutId="activeThumb"
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(45deg, ${goldColors.light}15, transparent)`,
                          }}
                        />
                      )}
                    </motion.div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar: Discover More */}
        <div className="relative z-20 flex items-center justify-center px-6 lg:px-8 pb-6 flex-shrink-0 mt-auto">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="flex flex-col items-center gap-2 cursor-pointer"
            onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
          >
            <span
              className="text-[8px] tracking-[0.2em] uppercase"
              style={{ color: goldColors.light }}
            >
              Discover More
            </span>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              className="flex flex-col items-center gap-1"
            >
              <div className="w-[1px] h-3" style={{ background: goldColors.metallic }} />
              <div className="w-[1px] h-2" style={{ background: goldColors.metallic }} />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
