import Link from 'next/link'
import { Search, Home, Mail, Phone, ArrowRight, Lightbulb } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-background text-foreground flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl">
          {/* Error code */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              <h1
                className="text-8xl md:text-9xl font-light tracking-tighter leading-none"
                style={{ color: 'var(--gold-light)' }}
              >
                404
              </h1>
              <div
                className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 h-1 rounded-full"
                style={{
                  width: '60%',
                  background: 'var(--gold-light)',
                  opacity: 0.3,
                }}
              />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-6">
            <h2 className="text-3xl md:text-4xl font-light mb-3">Page Not Found</h2>
            <p className="text-lg text-foreground/60 font-light leading-relaxed max-w-xl mx-auto">
              The page you&apos;re looking for has wandered off. Perhaps it&apos;s attending an
              event without us? Let&apos;s help you get back on track.
            </p>
          </div>

          {/* Quick actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link
              href="/"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider text-black transition-all hover:shadow-lg"
              style={{
                background: 'var(--gold-metallic)',
              }}
            >
              <Home size={16} />
              Back to Home
            </Link>
            <Link
              href="/quote"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium uppercase tracking-wider border transition-all hover:opacity-70"
              style={{
                borderColor: 'var(--gold-border)',
                color: 'currentColor',
              }}
            >
              <Search size={16} />
              Get a Quote
            </Link>
          </div>

          {/* Helpful suggestions */}
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            {/* Suggestion 1: Browse Services */}
            <Link
              href="/services"
              className="p-6 rounded-xl border transition-all hover:shadow-md"
              style={{
                borderColor: 'var(--gold-border)',
                backgroundColor: 'var(--gold-glow)',
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="p-3 rounded-lg flex-shrink-0"
                  style={{
                    background: 'var(--gold-glow)',
                  }}
                >
                  <Lightbulb size={20} style={{ color: 'var(--gold-light)' }} />
                </div>
                <div>
                  <h3 className="font-light text-base mb-1">Browse Services</h3>
                  <p className="text-sm text-foreground/60">
                    Explore our wedding, graduation, birthday & corporate event services.
                  </p>
                </div>
              </div>
            </Link>

            {/* Suggestion 2: Build a Quote */}
            <Link
              href="/quote"
              className="p-6 rounded-xl border transition-all hover:shadow-md"
              style={{
                borderColor: 'var(--gold-border)',
                backgroundColor: 'var(--gold-glow)',
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="p-3 rounded-lg flex-shrink-0"
                  style={{
                    background: 'var(--gold-glow)',
                  }}
                >
                  <ArrowRight size={20} style={{ color: 'var(--gold-light)' }} />
                </div>
                <div>
                  <h3 className="font-light text-base mb-1">Build Your Own Quote</h3>
                  <p className="text-sm text-foreground/60">
                    Create a custom quote by selecting services and items for your event.
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Contact section */}
          <div
            className="p-8 rounded-xl border text-center"
            style={{
              borderColor: 'var(--gold-border)',
              backgroundColor: 'var(--gold-glow)',
            }}
          >
            <h3 className="text-lg font-light mb-4">Can&apos;t Find What You Need?</h3>
            <p className="text-sm text-foreground/70 mb-6">
              Get in touch with our events team. We&apos;re here to help plan your perfect event.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <a
                href="mailto:hello@eventsdistrict.co.ke"
                className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
                style={{ color: 'var(--gold-light)' }}
              >
                <Mail size={16} />
                hello@eventsdistrict.co.ke
              </a>
              <div
                className="w-px h-6 hidden sm:block"
                style={{ backgroundColor: 'var(--gold-border)' }}
              />
              <a
                href="tel:+254768842000"
                className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
                style={{ color: 'var(--gold-light)' }}
              >
                <Phone size={16} />
                +254 768 842 000
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
