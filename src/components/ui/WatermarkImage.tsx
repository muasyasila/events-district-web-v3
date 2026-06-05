'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

interface WatermarkImageProps {
  src: string
  alt: string
  className?: string
  onClick?: () => void
}

export function WatermarkImage({ src, alt, className = '', onClick }: WatermarkImageProps) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div 
      className="relative overflow-hidden group cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <img src={src} alt={alt} className={`${className} object-cover`} />
      
      {/* Diagonal repeating watermark */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Ctext x='50%25' y='50%25' font-size='13' fill='white' font-weight='500' text-anchor='middle' dominant-baseline='middle' transform='rotate(-25, 80, 80)'%3EEVENTS DISTRICT%3C/text%3E%3C/svg%3E")`,
          backgroundSize: '160px 160px',
          backgroundRepeat: 'repeat',
        }}
      />
      
      {/* Corner watermark */}
      <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[7px] text-white/80 pointer-events-none z-10">
        © Events District
      </div>
      
      {/* Hover overlay with protection message */}
      {isHovered && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none transition-opacity z-10"
        >
          <p className="text-white text-[9px] uppercase tracking-wider font-medium">Protected Content</p>
        </motion.div>
      )}
    </div>
  )
}