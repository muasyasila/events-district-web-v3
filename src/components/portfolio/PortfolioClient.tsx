'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Grid,
  ChevronRight,
  ArrowLeft,
  X,
  MapPin,
  Users,
  Calendar,
  Share2,
  Check,
  ExternalLink,
  ArrowRight,
} from 'lucide-react'
import Link from 'next/link'
import { ProtectImages } from '@/components/ui/ProtectImages'
import { PortfolioImage } from '@/components/portfolio/PortfolioImage'
import { getPortfolioIcon } from '@/lib/portfolioIcons'
import type { PortfolioCategory, PortfolioProjectWithDetails } from '@/types/portfolio'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

const PORTFOLIO_IMAGE_NOTICE =
  '© Events District. No reproduction or reuse without written permission.'

// Single Image View Modal Component with Navigation - Keyboard navigation fixed
function SingleImageViewModal({
  images,
  currentIndex,
  title,
  onClose,
  onNavigate,
}: {
  images: string[]
  currentIndex: number
  title: string
  onClose: () => void
  onNavigate: (newIndex: number) => void
}) {
  // Handle keyboard navigation for single image view only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent any background navigation
      e.preventDefault()
      e.stopPropagation()
      e.stopImmediatePropagation()

      if (e.key === 'ArrowLeft') {
        const newIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1
        onNavigate(newIndex)
      } else if (e.key === 'ArrowRight') {
        const newIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0
        onNavigate(newIndex)
      } else if (e.key === 'Escape') {
        onClose()
      }
    }

    // Add event listener with high priority
    window.addEventListener('keydown', handleKeyDown, { capture: true, passive: false })
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [currentIndex, images.length, onNavigate, onClose])

  const currentImage = images[currentIndex]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1200] bg-black/98 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Fixed position overlay for consistent arrow placement */}
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Close Button - Fixed position */}
        <button
          onClick={onClose}
          className="fixed top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm"
        >
          <X size={20} className="text-white" />
        </button>

        {/* Navigation Arrows - Fixed positions on screen edges */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onNavigate(currentIndex > 0 ? currentIndex - 1 : images.length - 1)
          }}
          className="fixed left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm"
        >
          <ChevronRight size={28} className="text-white rotate-180" />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation()
            onNavigate(currentIndex < images.length - 1 ? currentIndex + 1 : 0)
          }}
          className="fixed right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm"
        >
          <ChevronRight size={28} className="text-white" />
        </button>

        {/* Image Counter - Fixed position */}
        <div className="fixed top-4 left-4 z-20 px-3 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px]">
          {currentIndex + 1} / {images.length}
        </div>

        {/* Main Image */}
        <div className="flex max-h-[90vh] max-w-[90vw] flex-col items-center">
          <div
            className="relative h-[85vh] w-[90vw] max-w-6xl overflow-hidden rounded-2xl border"
            style={{ borderColor: gold.border }}
          >
            <PortfolioImage
              src={currentImage}
              alt={title}
              loading="eager"
              sizes="90vw"
              imageClassName="object-contain pointer-events-none"
            />
          </div>
          <p className="mt-2 text-center text-[9px] text-white/60">{PORTFOLIO_IMAGE_NOTICE}</p>
        </div>
      </div>
    </motion.div>
  )
}

// Full Gallery Modal Component
function FullGalleryModal({
  images,
  title,
  onClose,
}: {
  images: string[]
  title: string
  onClose: () => void
}) {
  const [selectedFullImageIndex, setSelectedFullImageIndex] = useState<number | null>(null)

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl max-h-[85vh] bg-background rounded-2xl overflow-hidden border"
          style={{ borderColor: gold.border }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm"
          >
            <X size={20} className="text-white" />
          </button>

          <div className="p-4 md:p-6">
            <h3 className="text-lg md:text-xl font-light text-foreground mb-4">
              All Photos <span className="text-foreground/40">({images.length})</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[65vh] overflow-y-auto p-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedFullImageIndex(idx)
                  }}
                  aria-label={`View photo ${idx + 1} of ${title}`}
                  className="protected-image-container group relative aspect-square rounded-lg overflow-hidden border-2 border-transparent transition-all duration-200 hover:scale-105"
                >
                  <PortfolioImage
                    src={img}
                    alt={`${title} ${idx + 1}`}
                    loading="lazy"
                    sizes="20vw"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-[10px] uppercase tracking-wider">View</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="text-center mt-4 pt-2 border-t" style={{ borderColor: gold.border }}>
              <p className="text-[9px] text-foreground/40">
                {images.length} photos available. {PORTFOLIO_IMAGE_NOTICE}
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Single Image View Modal */}
      <AnimatePresence>
        {selectedFullImageIndex !== null && (
          <SingleImageViewModal
            images={images}
            currentIndex={selectedFullImageIndex}
            title={title}
            onClose={() => setSelectedFullImageIndex(null)}
            onNavigate={(newIndex) => setSelectedFullImageIndex(newIndex)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

export function PortfolioProjectDetail({ project }: { project: PortfolioProjectWithDetails }) {
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'error'>('idle')
  const [selectedImage, setSelectedImage] = useState(0)
  const [showFullGallery, setShowFullGallery] = useState(false)
  const [showInquiryModal, setShowInquiryModal] = useState(false)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const autoPlayIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const touchStartX = useRef<number>(0)
  const touchEndX = useRef<number>(0)

  const images =
    project.images.length > 0
      ? project.images
      : project.hero_image_url
        ? [project.hero_image_url]
        : []

  // Number of thumbnails to show directly (adaptive based on screen size)
  const [visibleThumbnails, setVisibleThumbnails] = useState(8)

  useEffect(() => {
    const updateVisibleThumbnails = () => {
      if (window.innerWidth < 640) {
        setVisibleThumbnails(5)
      } else if (window.innerWidth < 768) {
        setVisibleThumbnails(7)
      } else {
        setVisibleThumbnails(8)
      }
    }
    updateVisibleThumbnails()
    window.addEventListener('resize', updateVisibleThumbnails)
    return () => window.removeEventListener('resize', updateVisibleThumbnails)
  }, [])

  // Auto-rotate functionality
  useEffect(() => {
    if (isAutoPlaying && images.length > 0) {
      autoPlayIntervalRef.current = setInterval(() => {
        setSelectedImage((prev) => (prev + 1) % images.length)
      }, 8000) // 8 seconds per image
    }

    return () => {
      if (autoPlayIntervalRef.current) {
        clearInterval(autoPlayIntervalRef.current)
      }
    }
  }, [isAutoPlaying, images.length])

  // Reset auto-play timer on user interaction
  const resetAutoPlayTimer = () => {
    // Clear existing interval
    if (autoPlayIntervalRef.current) {
      clearInterval(autoPlayIntervalRef.current)
      autoPlayIntervalRef.current = null
    }

    // Clear any pending restart timeout
    if (autoPlayTimeoutRef.current) {
      clearTimeout(autoPlayTimeoutRef.current)
    }

    // Set auto-playing to false
    setIsAutoPlaying(false)

    // Schedule restart after 10 seconds of inactivity
    autoPlayTimeoutRef.current = setTimeout(() => {
      setIsAutoPlaying(true)
    }, 10000)
  }

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (autoPlayIntervalRef.current) {
        clearInterval(autoPlayIntervalRef.current)
      }
      if (autoPlayTimeoutRef.current) {
        clearTimeout(autoPlayTimeoutRef.current)
      }
    }
  }, [])

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      const field = document.createElement('textarea')
      field.value = window.location.href
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      const copied = document.execCommand('copy')
      field.remove()
      if (!copied) {
        setShareFeedback('error')
        window.setTimeout(() => setShareFeedback('idle'), 2500)
        return
      }
    }

    setShareFeedback('copied')
    window.setTimeout(() => setShareFeedback('idle'), 2500)
  }

  // Handle keyboard navigation for main modal - only when full gallery is NOT open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if single image view is NOT open
      if (showFullGallery) return

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        resetAutoPlayTimer()
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        resetAutoPlayTimer()
        setSelectedImage((prev) => (prev < images.length - 1 ? prev + 1 : 0))
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true, passive: false })
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [images.length, showFullGallery])

  // Touch swipe handlers for gallery images
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    touchEndX.current = e.changedTouches[0].clientX
    const swipeDistance = touchStartX.current - touchEndX.current

    if (Math.abs(swipeDistance) > 50) {
      resetAutoPlayTimer()
      if (swipeDistance > 0) {
        setSelectedImage((prev) => (prev + 1) % images.length)
      } else {
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1))
      }
    }
  }

  const remainingCount = images.length - visibleThumbnails
  const showViewAllButton = remainingCount > 0

  return (
    <>
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-background"
      >
        <div className="h-px w-full" style={{ background: gold.metallic }} />
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10">
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-2 text-[10px] uppercase tracking-wider text-foreground/60 transition-colors hover:text-foreground"
          >
            <ArrowLeft size={14} /> Back to Portfolio
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            {/* Hero Image with Touch Swipe Support */}
            <div
              className="relative h-80 md:h-[30rem] lg:h-[36rem] cursor-pointer overflow-hidden bg-black"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <AnimatePresence mode="wait">
                {images[selectedImage] && (
                  <motion.div
                    key={selectedImage}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, ease: 'easeInOut' }}
                  >
                    <PortfolioImage
                      src={images[selectedImage]}
                      alt={project.title}
                      loading="eager"
                      sizes="100vw"
                      imageClassName="object-contain object-center pointer-events-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {images.length > 0 ? (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      resetAutoPlayTimer()
                      setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1))
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm z-10"
                  >
                    <ChevronRight size={20} className="text-white rotate-180" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      resetAutoPlayTimer()
                      setSelectedImage((prev) => (prev + 1) % images.length)
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm z-10"
                  >
                    <ChevronRight size={20} className="text-white" />
                  </button>

                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px] z-10">
                    {selectedImage + 1} / {images.length}
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-white/50">
                  No photos available
                </div>
              )}

              <div className="absolute top-4 left-4 z-10">
                <span className="text-[9px] uppercase tracking-wider px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white">
                  {project.category?.name || 'Uncategorized'}
                </span>
              </div>
            </div>
            <p className="mt-2 text-right text-[9px] text-foreground/40">
              {PORTFOLIO_IMAGE_NOTICE}
            </p>

            {/* Content */}
            <div className="py-6 md:py-10 w-full overflow-x-hidden">
              <div className="grid lg:grid-cols-3 gap-5 md:gap-8">
                <div className="lg:col-span-2 space-y-5 md:space-y-6 overflow-x-hidden">
                  <div className="w-full overflow-x-hidden">
                    <h2 className="text-xl md:text-2xl lg:text-3xl font-light text-foreground mb-2 break-words">
                      {project.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 md:gap-3 text-xs text-foreground/50">
                      {project.event_date_label && (
                        <div className="flex items-center gap-1">
                          <Calendar size={12} />
                          <span>{project.event_date_label}</span>
                        </div>
                      )}
                      {project.location && (
                        <div className="flex items-center gap-1">
                          <MapPin size={12} />
                          <span>{project.location}</span>
                        </div>
                      )}
                      {project.guest_count != null && (
                        <div className="flex items-center gap-1">
                          <Users size={12} />
                          <span>{project.guest_count} guests</span>
                        </div>
                      )}
                    </div>
                    {project.description && (
                      <p className="text-foreground/60 mt-3 md:mt-4 leading-relaxed text-xs md:text-sm break-words">
                        {project.description}
                      </p>
                    )}
                  </div>

                  {project.highlights.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-foreground mb-2 md:mb-3">
                        Event Highlights
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {project.highlights.map((highlight, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 text-xs text-foreground/60"
                          >
                            <ChevronRight size={12} style={{ color: gold.light }} />
                            <span className="break-words">{highlight}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Gallery Thumbnails - With View All Button */}
                  {images.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2 md:mb-3">
                        <h3 className="text-sm font-medium text-foreground">Gallery</h3>
                        {showViewAllButton && (
                          <button
                            onClick={() => setShowFullGallery(true)}
                            className="text-[9px] md:text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all hover:gap-2"
                            style={{ color: gold.light }}
                          >
                            View All ({images.length})
                            <ArrowRight size={10} />
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2 md:gap-3 overflow-x-auto overflow-y-hidden pb-4 scrollbar-thin scrollbar-track-transparent">
                        {images.slice(0, visibleThumbnails).map((img, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              resetAutoPlayTimer()
                              setSelectedImage(idx)
                            }}
                            className="relative flex-shrink-0 focus:outline-none"
                          >
                            <div
                              className={`protected-image-container w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden transition-all duration-300 border-2 ${
                                selectedImage === idx
                                  ? 'border-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.5)]'
                                  : 'border-transparent opacity-60 hover:opacity-100'
                              }`}
                            >
                              <PortfolioImage
                                src={img}
                                alt={`${project.title} ${idx + 1}`}
                                loading="lazy"
                                sizes="80px"
                              />
                            </div>
                            {selectedImage === idx && (
                              <div
                                className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 md:w-6 h-0.5 rounded-full"
                                style={{ background: gold.metallic }}
                              />
                            )}
                          </button>
                        ))}
                        {showViewAllButton && (
                          <button
                            onClick={() => setShowFullGallery(true)}
                            className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-lg border-2 border-dashed flex flex-col items-center justify-center transition-all hover:border-[#D4AF37] group"
                            style={{ borderColor: gold.border }}
                          >
                            <span className="text-[10px] md:text-xs font-medium text-foreground/50 group-hover:text-foreground/80">
                              +{remainingCount}
                            </span>
                            <span className="text-[7px] md:text-[8px] text-foreground/40">
                              more
                            </span>
                          </button>
                        )}
                      </div>
                      <p className="text-[9px] text-foreground/40">{PORTFOLIO_IMAGE_NOTICE}</p>
                    </div>
                  )}
                </div>

                {/* Sidebar */}
                <div className="space-y-4 md:space-y-5 overflow-x-hidden">
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInquiryModal(true)}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 md:px-4 rounded-full text-[9px] md:text-[10px] uppercase tracking-wider font-bold text-black transition-[filter] hover:brightness-110 text-center"
                      style={{ background: gold.metallic }}
                    >
                      Inquire About This Event <ExternalLink size={12} />
                    </button>
                    <button
                      onClick={handleShare}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 md:px-4 rounded-full text-[9px] md:text-[10px] uppercase tracking-wider border hover:bg-foreground/5 transition-colors"
                      style={{ borderColor: gold.border }}
                    >
                      {shareFeedback === 'copied' ? <Check size={12} /> : <Share2 size={12} />}
                      {shareFeedback === 'copied'
                        ? 'Link Copied!'
                        : shareFeedback === 'error'
                          ? 'Unable to Copy Link'
                          : 'Share This Project'}
                    </button>
                  </div>

                  <div
                    className="rounded-xl p-3 md:p-4 border text-center"
                    style={{ borderColor: gold.border, background: gold.glow }}
                  >
                    <p className="text-xs text-foreground/60 mb-2">Inspired by this event?</p>
                    <Link
                      href="/quote"
                      className="inline-flex items-center gap-1 text-[9px] md:text-[10px] uppercase tracking-wider"
                      style={{ color: gold.light }}
                    >
                      Get Your Quote <ArrowRight size={10} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.main>

      {/* Full Gallery Modal */}
      <AnimatePresence>
        {showFullGallery && (
          <FullGalleryModal
            images={images}
            title={project.title}
            onClose={() => setShowFullGallery(false)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showInquiryModal && (
          <PortfolioEventInquiryModal
            project={project}
            onClose={() => setShowInquiryModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

function PortfolioEventInquiryModal({
  project,
  onClose,
}: {
  project: PortfolioProjectWithDetails
  onClose: () => void
}) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' })

  const update =
    (field: keyof typeof formData) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFormData((current) => ({ ...current, [field]: event.target.value }))
    }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          message: formData.message,
          source: 'portfolio_project',
          portfolioProjectId: project.id,
        }),
      })
      const result: unknown = await response.json()
      const succeeded =
        typeof result === 'object' &&
        result !== null &&
        'success' in result &&
        result.success === true
      const error =
        typeof result === 'object' &&
        result !== null &&
        'error' in result &&
        typeof result.error === 'string'
          ? result.error
          : null

      if (!response.ok || !succeeded) {
        setErrorMessage(error || 'Unable to send your enquiry. Please try again.')
        return
      }

      setSubmitted(true)
    } catch {
      setErrorMessage('Network error. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-inquiry-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border bg-background p-5 md:p-7"
        style={{ borderColor: gold.border }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
              Enquire about this event
            </p>
            <h2 id="portfolio-inquiry-title" className="mt-2 text-xl font-light text-foreground">
              {project.title}
            </h2>
            <p className="mt-2 text-xs text-foreground/50">
              Your enquiry will include a link to this portfolio project.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event enquiry"
            className="rounded-full p-2 text-foreground/50 transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div
            className="rounded-xl border p-5 text-sm text-foreground/70"
            style={{ borderColor: gold.border }}
          >
            Thank you. Your enquiry about this event has been sent to the Events District team.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500"
              >
                {errorMessage}
              </p>
            )}
            <label className="block text-xs text-foreground/70">
              Your name
              <input
                required
                autoComplete="name"
                value={formData.name}
                onChange={update('name')}
                className="mt-1.5 w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-foreground/40"
              />
            </label>
            <label className="block text-xs text-foreground/70">
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={update('email')}
                className="mt-1.5 w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-foreground/40"
              />
            </label>
            <label className="block text-xs text-foreground/70">
              Phone number
              <input
                required
                type="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={update('phone')}
                className="mt-1.5 w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-foreground/40"
              />
            </label>
            <label className="block text-xs text-foreground/70">
              Message (optional)
              <textarea
                rows={3}
                value={formData.message}
                onChange={update('message')}
                className="mt-1.5 w-full resize-y rounded-lg border border-foreground/15 bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-foreground/40"
              />
            </label>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border px-5 py-2.5 text-[10px] uppercase tracking-widest text-foreground/60 transition-colors hover:bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black disabled:cursor-not-allowed disabled:opacity-60"
                style={{ background: gold.metallic }}
              >
                {isSubmitting ? 'Sending…' : 'Send Enquiry'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}

// Portfolio Card Component
function PortfolioCard({ item }: { item: PortfolioProjectWithDetails }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.4 }}
      className="min-w-0"
    >
      <div className="protected-image-container">
        <Link href={`/portfolio/${item.id}`} className="group block">
          <div className="relative overflow-hidden rounded-xl aspect-[4/3]">
            {item.hero_image_url && (
              <PortfolioImage
                src={item.hero_image_url}
                alt={item.title}
                loading="lazy"
                sizes="(max-width: 768px) 100vw, 33vw"
                imageClassName="object-cover group-hover:scale-110 pointer-events-none"
              />
            )}
            {!item.hero_image_url && (
              <div className="absolute inset-0 flex items-center justify-center bg-foreground/5 text-xs text-foreground/40">
                Image unavailable
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            <div className="absolute inset-x-0 bottom-0 p-3 md:p-4 translate-y-0 md:translate-y-full md:group-hover:translate-y-0 transition-transform duration-500 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
              <h3 className="text-white text-sm md:text-base lg:text-lg font-light mb-1 break-words">
                {item.title}
              </h3>
              <div className="flex flex-wrap items-center gap-x-2 md:gap-x-3 gap-y-1 text-white/70 text-[8px] md:text-[10px]">
                {item.location && (
                  <span className="flex items-center gap-1">
                    <MapPin size={10} />
                    {item.location}
                  </span>
                )}
                {item.guest_count != null && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Users size={10} />
                      {item.guest_count} guests
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className="text-[7px] md:text-[8px] uppercase tracking-wider"
                  style={{ color: gold.light }}
                >
                  View More
                </span>
                <ChevronRight size={10} className="text-white" />
              </div>
            </div>

            <div className="absolute top-2 left-2 md:top-3 md:left-3">
              <span className="text-[7px] md:text-[8px] uppercase tracking-wider px-1.5 py-0.5 md:px-2 md:py-1 rounded-full bg-black/60 backdrop-blur-sm text-white">
                {item.category?.name || 'Uncategorized'}
              </span>
            </div>
          </div>
        </Link>
        <p className="mt-2 text-[9px] leading-relaxed text-foreground/40">
          {PORTFOLIO_IMAGE_NOTICE}
        </p>
      </div>
    </motion.div>
  )
}

// Stats Section
function StatsSection() {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 py-6 md:py-8 border-y"
      style={{ borderColor: gold.border }}
    >
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>
          150+
        </div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">
          Events Executed
        </div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>
          98%
        </div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">
          Happy Clients
        </div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>
          10+
        </div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">
          Years Experience
        </div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>
          100%
        </div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">
          Commitment
        </div>
      </div>
    </div>
  )
}

interface PortfolioClientProps {
  categories: PortfolioCategory[]
  projects: PortfolioProjectWithDetails[]
}

export function PortfolioClient({ categories, projects }: PortfolioClientProps) {
  const [activeCategory, setActiveCategory] = useState('all')

  const categoryTabs = useMemo(
    () => [
      { id: 'all', name: 'All Work', icon: Grid },
      ...categories.map((c) => ({
        id: String(c.id),
        name: c.name,
        icon: getPortfolioIcon(c.icon),
      })),
    ],
    [categories]
  )

  const filteredItems = useMemo(
    () =>
      activeCategory === 'all'
        ? projects
        : projects.filter((item) => String(item.category_id) === activeCategory),
    [activeCategory, projects]
  )

  return (
    <main className="min-h-screen bg-background portfolio-protected">
      <ProtectImages />

      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <section className="relative overflow-hidden pt-16 pb-10 md:pt-32 md:pb-20">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-0 right-0 w-[30rem] h-[30rem] md:w-[40rem] md:h-[40rem] rounded-full opacity-30"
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
            <h1 className="text-2xl md:text-4xl lg:text-5xl xl:text-6xl font-light text-foreground mb-2 md:mb-3">
              Our{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                work
              </span>
            </h1>
            <p className="text-foreground/60 text-xs md:text-sm lg:text-base max-w-2xl mx-auto px-4">
              A curated selection of our favorite events. Each project tells a unique story of
              creativity, precision, and unforgettable moments.
            </p>
            <p className="text-foreground/40 text-[9px] md:text-[10px] mt-2 md:mt-3">
              {PORTFOLIO_IMAGE_NOTICE}
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
        <StatsSection />
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-12">
        <div className="flex flex-nowrap md:flex-wrap justify-start md:justify-center gap-1.5 md:gap-2 overflow-x-auto pb-2 md:pb-0">
          {categoryTabs.map((cat) => {
            const Icon = cat.icon
            const isActive = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1 md:gap-1.5 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-[8px] md:text-[9px] lg:text-[10px] uppercase tracking-wider transition-all duration-300 whitespace-nowrap ${
                  isActive ? 'text-black' : 'text-foreground/50'
                }`}
                style={
                  isActive ? { background: gold.metallic } : { border: `1px solid ${gold.border}` }
                }
              >
                <Icon size={12} />
                {cat.name}
              </button>
            )
          })}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-12 md:pb-20">
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <PortfolioCard key={item.id} item={item} />
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12 md:py-16">
            <p className="text-foreground/40 text-xs md:text-sm">
              No projects found in this category.
            </p>
          </div>
        )}
      </div>

      <section
        className="relative overflow-hidden py-10 md:py-20 border-t"
        style={{ borderColor: gold.border }}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-foreground mb-2 md:mb-3">
              Ready to create your own{' '}
              <span className="italic" style={{ color: gold.light }}>
                story?
              </span>
            </h2>
            <p className="text-foreground/50 text-[10px] md:text-xs lg:text-sm mb-4 md:mb-6 max-w-md mx-auto px-4">
              Let&apos;s bring your vision to life with the same excellence you&apos;ve seen.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 md:gap-3 justify-center px-4">
              <Link
                href="/contact"
                className="px-4 md:px-6 py-2 md:py-2.5 rounded-full text-[8px] md:text-[9px] lg:text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 text-center"
                style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
              >
                Start Your Project
              </Link>
              <Link
                href="/quote"
                className="px-4 md:px-6 py-2 md:py-2.5 rounded-full text-[8px] md:text-[9px] lg:text-[10px] uppercase tracking-widest border transition-all hover:bg-foreground/5 text-center"
                style={{ borderColor: gold.border }}
              >
                Get a Quote
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="text-center py-3 md:py-4 border-t" style={{ borderColor: gold.border }}>
        <p className="text-[9px] md:text-[10px] text-foreground/40">
          © {new Date().getFullYear()} Events District. All rights reserved.
        </p>
      </div>
    </main>
  )
}
