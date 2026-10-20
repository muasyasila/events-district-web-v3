'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

interface PortfolioImageProps {
  src: string
  alt: string
  className?: string
  imageClassName?: string
  sizes?: string
  loading?: 'eager' | 'lazy'
}

export function PortfolioImage({
  src,
  alt,
  className = '',
  imageClassName = 'object-cover',
  sizes = '100vw',
  loading = 'lazy',
}: PortfolioImageProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isLoaded = loadedSrc === src || failedSrc === src
  const hasError = failedSrc === src

  useEffect(() => {
    const image = imageRef.current
    if (image?.complete) {
      if (image.naturalWidth === 0) {
        setFailedSrc(src)
      } else {
        setLoadedSrc(src)
      }
    }
  }, [src])

  return (
    <div
      aria-busy={!isLoaded && !hasError}
      className={`relative h-full w-full overflow-hidden bg-foreground/5 ${className}`}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-foreground/5 via-foreground/10 to-foreground/5"
        />
      )}
      {!hasError ? (
        <Image
          ref={imageRef}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          loading={loading}
          decoding="async"
          draggable="false"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`transition-[opacity,transform] duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${imageClassName}`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/5 p-3 text-center text-xs text-foreground/40">
          Image unavailable
        </div>
      )}
    </div>
  )
}
