interface BrandLogoProps {
  dark?: boolean
  mobile?: boolean
}

export default function BrandLogo({ dark = false, mobile = false }: BrandLogoProps) {
  const wordmarkClass = mobile ? 'text-xl' : 'text-lg md:text-xl lg:text-2xl'

  return (
    <span className="inline-flex flex-col items-end leading-none">
      <span className="flex items-baseline gap-0.5">
        <span
          className={`${wordmarkClass} font-light tracking-[0.15em] uppercase ${dark ? 'text-white' : 'text-foreground'}`}
        >
          Events
        </span>
        <span
          className={`${wordmarkClass} font-bold tracking-[0.15em] uppercase bg-clip-text text-transparent`}
          style={{ backgroundImage: 'var(--gold-metallic)', WebkitBackgroundClip: 'text' }}
        >
          District
        </span>
      </span>
      <span
        className="mt-0.5 whitespace-nowrap text-[10px] font-light italic leading-tight tracking-normal text-foreground/55 sm:text-[11px]"
        style={{ fontFamily: 'var(--font-playfair)' }}
      >
        By Shakeys Cakes &amp; Events
      </span>
    </span>
  )
}
