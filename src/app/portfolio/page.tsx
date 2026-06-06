'use client'

import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Grid, Heart, Star, Camera, ChevronRight, 
  X, MapPin, Users, Clock, Quote, Calendar, 
  Share2, Copy, Check, ExternalLink, ArrowRight, ChevronLeft,
} from 'lucide-react'
import Link from 'next/link'
import { ProtectImages } from '@/components/ui/ProtectImages'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// Portfolio Categories
const CATEGORIES = [
  { id: 'all', name: 'All Work', icon: Grid },
  { id: 'wedding', name: 'Weddings', icon: Heart },
  { id: 'corporate', name: 'Corporate', icon: Star },
  { id: 'social', name: 'Social Events', icon: Camera },
]

// Portfolio Items - Using local WebP images
const PORTFOLIO_ITEMS = [
  {
    id: 1,
    title: 'Timeless Elegance Wedding',
    category: 'wedding',
    location: 'Nairobi, Kenya',
    guests: 280,
    date: 'March 2024',
    description: 'A breathtaking fusion of classic romance and modern sophistication. Crystal chandeliers, cascading florals, and a custom gold-accented stage created an unforgettable atmosphere for this 280-guest celebration.',
    highlights: [
      'Custom floral installations with 2000+ fresh roses',
      'LED dance floor with synchronized lighting',
      'Live 10-piece band performance',
      'Gourmet 5-course plated dinner'
    ],
    image: '/images/portfolio/wedding-1/hero.webp',
    gallery: Array.from({ length: 69 }, (_, i) => `/images/portfolio/wedding-1/${i + 1}.webp`),
  },
  {
    id: 2,
    title: 'The Makini Awards',
    category: 'corporate',
    location: 'Nairobi, Kenya',
    guests: 300,
    date: 'March 2025',
    description: 'The Makini Awards is the premier event hosted by Nafisika Trust, a non-profit organization in Kenya that partners with the Kenya Prisons Service to rehabilitate inmates and build capacity for correctional officers. The awards recognize excellence, innovation, and unwavering commitment to prison reforms across Kenya.',
    highlights: [
      'Awards presented to outstanding correctional officers and prison institutions',
      'Categories include "Most Effective Education Center" and more',
      'High-ranking government and business officials in attendance',
      'Supporting rehabilitation and economic empowerment programs',
      'Recognizing excellence in prison reforms across Kenya'
    ],
    image: '/images/portfolio/corporate-makini-awards/hero.webp',
    gallery: Array.from({ length: 11 }, (_, i) => `/images/portfolio/corporate-makini-awards/${i + 1}.webp`),
  },
  {
    id: 3,
    title: 'Luxury Picnic Experience',
    category: 'social',
    location: 'Karen, Nairobi',
    guests: 50,
    date: 'February 2024',
    description: 'Redefining outdoor luxury with bespoke picnic setups. Persian rugs, velvet cushions, gold flatware, and gourmet dining under the African sky.',
    highlights: [
      'Bespoke picnic setup with premium furnishings',
      'Gourmet grazing platter by private chef',
      'Professional photographer on-site',
      'Champagne bar with premium selections'
    ],
    image: '/images/portfolio/ngasia-1/hero.webp',
    gallery: Array.from({ length: 14 }, (_, i) => `/images/portfolio/ngasia-1/${i + 1}.webp`),
  },
  {
    id: 4,
    title: 'Grand Birthday Celebration',
    category: 'social',
    location: 'Nairobi, Kenya',
    guests: 200,
    date: 'January 2024',
    description: 'A milestone birthday transformed into an immersive wonderland. Custom themed decor, interactive experiences, and unforgettable moments.',
    highlights: [
      'Custom theme development and execution',
      '360-degree photo booth',
      'Fireworks display',
      'Personalized party favors for all guests'
    ],
    image: '/images/portfolio/social-2/hero.webp',
    gallery: Array.from({ length: 8 }, (_, i) => `/images/portfolio/social-2/${i + 1}.webp`),
  },
  {
  id: 5,
  title: 'Ultra-Luxury Wedding',
  category: 'wedding',
  location: 'Mombasa, Kenya',
  guests: 350,
  date: 'October 2024',
  description: 'A magnificent multi-day wedding celebration set against the stunning Indian Ocean coastline. This ultra-luxury wedding featured custom floral installations, an oceanfront ceremony at sunset, and a reception under a canopy of stars. Every detail was meticulously curated to create an unforgettable experience for the couple and their 350 guests.',
  highlights: [
    'Oceanfront ceremony setup with panoramic views',
    'Multi-day event coordination across 3 days',
    'International catering team serving global cuisine',
    'Custom furniture and luxury lounge areas',
    'Fireworks display over the ocean',
    'Traditional and modern fusion decor'
  ],
  image: '/images/portfolio/wedding-2/hero.webp',
  gallery: Array.from({ length: 15 }, (_, i) => `/images/portfolio/wedding-2/${i + 1}.webp`),
},
  {
  id: 6,
  title: 'University Graduation Ceremony',
  category: 'social',
  location: 'Nairobi, Kenya',
  guests: 500,
  date: 'June 2025',
  description: 'A grand graduation ceremony celebrating academic excellence. The event featured a magnificent stage design, branded backdrops, and elegant decor that honored the graduates and their achievements.',
  highlights: [
    'Custom stage design with university branding',
    'Photo backdrops for graduate portraits',
    'Elegant floral arrangements throughout the venue',
    'Directional signage and wayfinding',
    'VIP lounge area for faculty and families'
  ],
  image: '/images/portfolio/university-graduation/hero.webp',
  gallery: Array.from({ length: 42 }, (_, i) => `/images/portfolio/university-graduation/${i + 1}.webp`),
},
]

// Single Image View Modal Component with Navigation - Keyboard navigation fixed
function SingleImageViewModal({ images, currentIndex, title, onClose, onNavigate }: { 
  images: string[]; 
  currentIndex: number; 
  title: string; 
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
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
        <div className="relative rounded-2xl overflow-hidden border protected-image-container max-w-[90vw] max-h-[90vh]" style={{ borderColor: gold.border }}>
          <img 
            src={currentImage} 
            alt={title} 
            className="max-w-[90vw] max-h-[90vh] object-contain pointer-events-none"
            style={{ maxWidth: '90vw', maxHeight: '90vh' }}
            draggable="false"
          />
          {/* Single Copyright Watermark */}
          <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm px-2 py-1 rounded text-[7px] text-white/60 pointer-events-none">
            © Events District
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// Full Gallery Modal Component
function FullGalleryModal({ images, title, onClose, onSelectImage }: { 
  images: string[]; 
  title: string; 
  onClose: () => void; 
  onSelectImage: (index: number) => void;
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
          onClick={e => e.stopPropagation()}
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
                  className="group relative aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-[#D4AF37] transition-all duration-200 hover:scale-105"
                >
                  <img 
                    src={img} 
                    alt={`${title} ${idx + 1}`} 
                    className="w-full h-full object-cover pointer-events-none"
                    loading="lazy"
                    draggable="false"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-[10px] uppercase tracking-wider">View</span>
                  </div>
                </button>
              ))}
            </div>
            
            <div className="text-center mt-4 pt-2 border-t" style={{ borderColor: gold.border }}>
              <p className="text-[9px] text-foreground/40">
                {images.length} photos available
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

// Project Modal Component
function ProjectModal({ project, onClose }: { project: typeof PORTFOLIO_ITEMS[0]; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [showFullGallery, setShowFullGallery] = useState(false)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const autoPlayIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const touchStartX = useRef<number>(0)
  const touchEndX = useRef<number>(0)
  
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
    if (isAutoPlaying && project.gallery.length > 0) {
      autoPlayIntervalRef.current = setInterval(() => {
        setSelectedImage((prev) => (prev + 1) % project.gallery.length)
      }, 8000) // 8 seconds per image
    }
    
    return () => {
      if (autoPlayIntervalRef.current) {
        clearInterval(autoPlayIntervalRef.current)
      }
    }
  }, [isAutoPlaying, project.gallery.length])
  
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
  
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : project.gallery.length - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        resetAutoPlayTimer()
        setSelectedImage((prev) => (prev < project.gallery.length - 1 ? prev + 1 : 0))
      } else if (e.key === 'Escape') {
        onClose()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown, { capture: true, passive: false })
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [project.gallery.length, onClose, showFullGallery])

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
        setSelectedImage((prev) => (prev + 1) % project.gallery.length)
      } else {
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : project.gallery.length - 1))
      }
    }
  }

  const remainingCount = project.gallery.length - visibleThumbnails
  const showViewAllButton = remainingCount > 0

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[999] flex items-center justify-center bg-black/95 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl mx-4 my-8 bg-background rounded-2xl overflow-hidden border"
          style={{ borderColor: gold.border }}
          onClick={e => e.stopPropagation()}
        >
          <div className="max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <button
              onClick={onClose}
              className="fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm md:absolute md:top-4 md:right-4"
            >
              <X size={20} className="text-white" />
            </button>

            {/* Hero Image with Touch Swipe Support */}
            <div 
              className="relative h-64 md:h-96 cursor-pointer overflow-hidden protected-image-container bg-black"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={selectedImage}
                  src={project.gallery[selectedImage]}
                  alt={project.title}
                  className="w-full h-full object-cover object-center absolute inset-0 pointer-events-none"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                  draggable="false"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
              
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  resetAutoPlayTimer()
                  setSelectedImage((prev) => (prev > 0 ? prev - 1 : project.gallery.length - 1))
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm z-10"
              >
                <ChevronRight size={20} className="text-white rotate-180" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  resetAutoPlayTimer()
                  setSelectedImage((prev) => (prev + 1) % project.gallery.length)
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm z-10"
              >
                <ChevronRight size={20} className="text-white" />
              </button>
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px] z-10">
                {selectedImage + 1} / {project.gallery.length}
              </div>
              
              <div className="absolute top-4 left-4 z-10">
                <span className="text-[9px] uppercase tracking-wider px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white">
                  {project.category}
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 md:p-8 w-full overflow-x-hidden">
              <div className="grid lg:grid-cols-3 gap-5 md:gap-8">
                <div className="lg:col-span-2 space-y-5 md:space-y-6 overflow-x-hidden">
                  <div className="w-full overflow-x-hidden">
                    <h2 className="text-xl md:text-2xl lg:text-3xl font-light text-foreground mb-2 break-words">{project.title}</h2>
                    <div className="flex flex-wrap items-center gap-2 md:gap-3 text-xs text-foreground/50">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{project.date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin size={12} />
                        <span>{project.location}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users size={12} />
                        <span>{project.guests} guests</span>
                      </div>
                    </div>
                    <p className="text-foreground/60 mt-3 md:mt-4 leading-relaxed text-xs md:text-sm break-words">
                      {project.description}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-foreground mb-2 md:mb-3">Event Highlights</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {project.highlights.map((highlight, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-foreground/60">
                          <ChevronRight size={12} style={{ color: gold.light }} />
                          <span className="break-words">{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Gallery Thumbnails - With View All Button */}
                  <div>
                    <div className="flex items-center justify-between mb-2 md:mb-3">
                      <h3 className="text-sm font-medium text-foreground">Gallery</h3>
                      {showViewAllButton && (
                        <button
                          onClick={() => setShowFullGallery(true)}
                          className="text-[9px] md:text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all hover:gap-2"
                          style={{ color: gold.light }}
                        >
                          View All ({project.gallery.length})
                          <ArrowRight size={10} />
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2 md:gap-3 overflow-x-auto overflow-y-hidden pb-4 scrollbar-thin scrollbar-track-transparent">
                      {project.gallery.slice(0, visibleThumbnails).map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            resetAutoPlayTimer()
                            setSelectedImage(idx)
                          }}
                          className="relative flex-shrink-0 focus:outline-none"
                        >
                          <div
                            className={`w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden transition-all duration-300 border-2 ${
                              selectedImage === idx 
                                ? 'border-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.5)]' 
                                : 'border-transparent opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img 
                              src={img} 
                              alt={`${project.title} ${idx + 1}`} 
                              className="w-full h-full object-cover pointer-events-none"
                              loading="lazy"
                              draggable="false"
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
                          <span className="text-[7px] md:text-[8px] text-foreground/40">more</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-4 md:space-y-5 overflow-x-hidden">
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                    <Link
                      href="/contact"
                      className="flex items-center justify-center gap-2 py-2.5 px-3 md:px-4 rounded-full text-[9px] md:text-[10px] uppercase tracking-wider font-bold text-black transition-all hover:scale-105 text-center"
                      style={{ background: gold.metallic }}
                    >
                      Inquire About This Event <ExternalLink size={12} />
                    </Link>
                    <button
                      onClick={handleShare}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 md:px-4 rounded-full text-[9px] md:text-[10px] uppercase tracking-wider border hover:bg-foreground/5 transition-colors"
                      style={{ borderColor: gold.border }}
                    >
                      {copied ? <Check size={12} /> : <Share2 size={12} />}
                      {copied ? 'Link Copied!' : 'Share This Project'}
                    </button>
                  </div>

                  <div className="rounded-xl p-3 md:p-4 border text-center" style={{ borderColor: gold.border, background: gold.glow }}>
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
          </div>
        </motion.div>
      </motion.div>

      {/* Full Gallery Modal */}
      <AnimatePresence>
        {showFullGallery && (
          <FullGalleryModal
            images={project.gallery}
            title={project.title}
            onClose={() => setShowFullGallery(false)}
            onSelectImage={(index) => {
              resetAutoPlayTimer()
              setSelectedImage(index)
            }}
          />
        )}
      </AnimatePresence>
    </>
  )
}

// Portfolio Card Component
function PortfolioCard({ item, onClick }: { item: typeof PORTFOLIO_ITEMS[0]; onClick: () => void }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.4 }}
      className="group cursor-pointer protected-image-container"
      onClick={onClick}
    >
      <div className="relative overflow-hidden rounded-xl aspect-[4/3]">
        <img
          src={item.image}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 pointer-events-none"
          loading="lazy"
          draggable="false"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="absolute inset-x-0 bottom-0 p-3 md:p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
          <h3 className="text-white text-sm md:text-base lg:text-lg font-light mb-1 break-words">{item.title}</h3>
          <div className="flex flex-wrap items-center gap-x-2 md:gap-x-3 gap-y-1 text-white/70 text-[8px] md:text-[10px]">
            <span className="flex items-center gap-1">
              <MapPin size={10} />
              {item.location}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Users size={10} />
              {item.guests} guests
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[7px] md:text-[8px] uppercase tracking-wider" style={{ color: gold.light }}>
              View Project
            </span>
            <ChevronRight size={10} className="text-white" />
          </div>
        </div>

        <div className="absolute top-2 left-2 md:top-3 md:left-3">
          <span className="text-[7px] md:text-[8px] uppercase tracking-wider px-1.5 py-0.5 md:px-2 md:py-1 rounded-full bg-black/60 backdrop-blur-sm text-white">
            {item.category}
          </span>
        </div>
      </div>
    </motion.div>
  )
}

// Stats Section
function StatsSection() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 py-6 md:py-8 border-y" style={{ borderColor: gold.border }}>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>500+</div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">Events Executed</div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>98%</div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">Happy Clients</div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>10+</div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">Years Experience</div>
      </div>
      <div className="text-center">
        <div className="text-xl md:text-2xl lg:text-3xl font-light" style={{ color: gold.light }}>100%</div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-wider text-foreground/40 mt-1">Commitment</div>
      </div>
    </div>
  )
}

export default function PortfolioPage() {
  const [activeCategory, setActiveCategory] = useState('all')
  const [selectedProject, setSelectedProject] = useState<typeof PORTFOLIO_ITEMS[0] | null>(null)
  const [filteredItems, setFilteredItems] = useState(PORTFOLIO_ITEMS)

  useEffect(() => {
    if (activeCategory === 'all') {
      setFilteredItems(PORTFOLIO_ITEMS)
    } else {
      setFilteredItems(PORTFOLIO_ITEMS.filter(item => item.category === activeCategory))
    }
  }, [activeCategory])

  return (
    <main className="min-h-screen bg-background portfolio-protected">
      <ProtectImages />
      
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <section className="relative overflow-hidden pt-16 pb-10 md:pt-32 md:pb-20">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[30rem] h-[30rem] md:w-[40rem] md:h-[40rem] rounded-full opacity-30"
            style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }} />
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="flex justify-center mb-4 md:mb-5">
              <div className="w-8 h-px md:w-12" style={{ background: gold.metallic }} />
            </div>
            <h1 className="text-2xl md:text-4xl lg:text-5xl xl:text-6xl font-light text-foreground mb-2 md:mb-3">
              Our{' '}
              <span className="italic bg-clip-text text-transparent" style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}>
                work
              </span>
            </h1>
            <p className="text-foreground/60 text-xs md:text-sm lg:text-base max-w-2xl mx-auto px-4">
              A curated selection of our favorite events. Each project tells a unique story of creativity, precision, and unforgettable moments.
            </p>
            <p className="text-foreground/30 text-[8px] md:text-[9px] mt-2 md:mt-3">
              © All images are protected by copyright. Unauthorized use is prohibited.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
        <StatsSection />
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-12">
        <div className="flex flex-nowrap md:flex-wrap justify-start md:justify-center gap-1.5 md:gap-2 overflow-x-auto pb-2 md:pb-0">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon
            const isActive = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1 md:gap-1.5 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-[8px] md:text-[9px] lg:text-[10px] uppercase tracking-wider transition-all duration-300 whitespace-nowrap ${
                  isActive ? 'text-black' : 'text-foreground/50'
                }`}
                style={isActive ? { background: gold.metallic } : { border: `1px solid ${gold.border}` }}
              >
                <Icon size={12} />
                {cat.name}
              </button>
            )
          })}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-12 md:pb-20">
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {filteredItems.map(item => (
              <PortfolioCard key={item.id} item={item} onClick={() => setSelectedProject(item)} />
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12 md:py-16">
            <p className="text-foreground/40 text-xs md:text-sm">No projects found in this category.</p>
          </div>
        )}
      </div>

      <section className="relative overflow-hidden py-10 md:py-20 border-t" style={{ borderColor: gold.border }}>
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-foreground mb-2 md:mb-3">
              Ready to create your own <span className="italic" style={{ color: gold.light }}>story?</span>
            </h2>
            <p className="text-foreground/50 text-[10px] md:text-xs lg:text-sm mb-4 md:mb-6 max-w-md mx-auto px-4">
              Let's bring your vision to life with the same excellence you've seen.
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
        <p className="text-[7px] md:text-[8px] text-foreground/30">
          © {new Date().getFullYear()} Events District. All rights reserved. All images are protected by copyright law.
        </p>
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
        )}
      </AnimatePresence>
    </main>
  )
}