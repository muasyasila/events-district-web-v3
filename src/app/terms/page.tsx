'use client'

import React, { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Shield,
  FileText,
  CreditCard,
  Clock,
  Scale,
  AlertCircle,
  Mail,
  Phone,
  MapPin,
  ArrowRight,
  CheckCircle,
  FileCheck,
  Users,
  Calendar,
  DollarSign,
  Globe,
  Lock,
} from 'lucide-react'
import Link from 'next/link'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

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

// Get today's date formatted
const getTodayDate = () => {
  const date = new Date()
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

const SECTIONS = [
  {
    id: 'agreement',
    title: 'Agreement to Terms',
    icon: FileCheck,
    content: [
      {
        subtitle: 'Acceptance of Terms',
        items: [
          'By accessing or using the Events District website and services, you agree to be bound by these Terms of Service',
          'If you disagree with any part of these terms, you may not access our services',
          'These terms apply to all visitors, users, and others who access our services',
          'We reserve the right to modify these terms at any time without prior notice',
        ],
      },
    ],
  },
  {
    id: 'services',
    title: 'Our Services',
    icon: Calendar,
    content: [
      {
        subtitle: 'Event Design Services',
        items: [
          'Wedding decoration and planning services',
          'Birthday and graduation party decorations',
          'Corporate event design and execution',
          'Luxury picnic setups',
          'Custom event styling and consultation',
          'Cakes and confectionery (through Shakeys Cakes & Events)',
        ],
      },
      {
        subtitle: 'Quote Engine',
        items: [
          'Instant quotes available for select services',
          'Quotes are estimates and subject to final confirmation',
          'Prices may vary based on final requirements and availability',
          'All quotes are valid for 15 days from date of issue',
        ],
      },
    ],
  },
  {
    id: 'bookings',
    title: 'Bookings & Payments',
    icon: CreditCard,
    content: [
      {
        subtitle: 'Deposit Requirements',
        items: [
          'A non-refundable deposit of 50% is required to secure your booking',
          'Deposits must be paid within 7 days of receiving your quote',
          'Your event date is not secured until the deposit is received',
          'Deposits are non-refundable but may be transferable to another date subject to availability',
        ],
      },
      {
        subtitle: 'Final Payment',
        items: [
          'Remaining balance is due 14 days before your event date',
          'Late payments may result in cancellation of services',
          'We accept M-Pesa, bank transfers, and credit/debit cards',
          'All payments must be made in Kenyan Shillings (KES)',
        ],
      },
      {
        subtitle: 'Cancellation Policy',
        items: [
          'Cancellations 30+ days before event: 50% of total amount refunded (deposit non-refundable)',
          'Cancellations 14-29 days before event: 25% of total amount refunded',
          'Cancellations less than 14 days before event: No refund',
          'All cancellation requests must be submitted in writing via email',
        ],
      },
    ],
  },
  {
    id: 'revisions',
    title: 'Revisions & Changes',
    icon: Clock,
    content: [
      {
        subtitle: 'Design Revisions',
        items: [
          'Major changes to event scope may require a new quote',
          'All revision requests must be submitted at least 21 days before your event',
        ],
      },
      {
        subtitle: 'Date Changes',
        items: [
          'Date changes are subject to availability',
          'A rescheduling fee of KES 10,000 applies for date changes',
          'Date changes must be requested at least 30 days before original event date',
          'Only one date change is permitted per booking',
        ],
      },
    ],
  },
  {
    id: 'intellectual',
    title: 'Intellectual Property',
    icon: Shield,
    content: [
      {
        subtitle: 'Our Content',
        items: [
          'All website content, images, designs, and logos are property of Events District',
          'You may not reproduce, distribute, or modify our content without permission',
          'Portfolio images are protected by copyright',
          'Unauthorized use of our content may result in legal action',
        ],
      },
      {
        subtitle: 'Your Content',
        items: [
          'You retain ownership of any content you submit to us',
          'By submitting content, you grant us permission to use it for service delivery',
          'We may request to use event photos in our portfolio with your consent',
          'You are responsible for ensuring you have rights to any content you provide',
        ],
      },
    ],
  },
  {
    id: 'limitations',
    title: 'Limitations of Liability',
    icon: Scale,
    content: [
      {
        subtitle: 'Service Delivery',
        items: [
          'We strive to deliver services as agreed, but cannot guarantee perfection',
          'We are not liable for issues caused by third-party vendors',
          'Maximum liability is limited to the amount paid for your event',
          'We are not responsible for weather-related disruptions',
        ],
      },
      {
        subtitle: 'Force Majeure',
        items: [
          'We are not liable for delays or failures caused by circumstances beyond our control',
          'Force majeure includes natural disasters, strikes, pandemics, government actions',
          'In such cases, we will work with you to reschedule or provide partial refunds',
          'Events cancelled due to government restrictions will receive full credit',
        ],
      },
    ],
  },
  {
    id: 'user-conduct',
    title: 'User Conduct',
    icon: Users,
    content: [
      {
        subtitle: 'Prohibited Activities',
        items: [
          'Harassing or abusing our staff or vendors',
          'Providing false or misleading information',
          'Attempting to interfere with our website or services',
          'Using our services for any illegal purpose',
          'Sharing quotes or proposals with third parties without permission',
        ],
      },
    ],
  },
  {
    id: 'third-party',
    title: 'Third-Party Services',
    icon: Globe,
    content: [
      {
        subtitle: 'Vendors & Partners',
        items: [
          'We work with trusted third-party vendors for certain services',
          'We are not responsible for the actions of independent contractors',
          'Vendor issues will be addressed with our assistance but are ultimately their responsibility',
          'We recommend separate agreements with vendors for large-scale events',
        ],
      },
      {
        subtitle: 'External Links',
        items: [
          'Our website may contain links to external sites',
          'We are not responsible for the content or practices of third-party sites',
          'You access external links at your own risk',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy & Data',
    icon: Lock,
    content: [
      {
        subtitle: 'Data Collection',
        items: [
          'We collect personal information as outlined in our Privacy Policy',
          'Your data is used to provide and improve our services',
          'We do not sell your personal information to third parties',
          'You have the right to access, correct, or delete your data',
        ],
      },
    ],
  },
  {
    id: 'disputes',
    title: 'Dispute Resolution',
    icon: Scale,
    content: [
      {
        subtitle: 'Governing Law',
        items: [
          'These terms are governed by the laws of Kenya',
          'Any disputes shall be resolved in Nairobi, Kenya',
          'You agree to submit to the jurisdiction of Kenyan courts',
        ],
      },
      {
        subtitle: 'Resolution Process',
        items: [
          'We encourage informal resolution first by contacting us directly',
          'If unresolved, mediation will be attempted before legal action',
          'Both parties agree to act in good faith to resolve disputes',
          'Legal action may be taken as a last resort',
        ],
      },
    ],
  },
]

const CONTACT_INFO = [
  {
    icon: Mail,
    label: 'Email',
    value: 'hello@eventsdistrict.co.ke',
    href: 'mailto:hello@eventsdistrict.co.ke',
  },
  { icon: Phone, label: 'Phone', value: '+254 768 842 000', href: 'tel:+254768842000' },
  { icon: MapPin, label: 'Address', value: 'Nairobi, Kenya', href: 'https://maps.google.com' },
]

export default function TermsPage() {
  const [activeSection, setActiveSection] = useState<string>('agreement')
  const sectionRefs = useRef<{ [key: string]: HTMLDivElement | null }>({})

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 120

      for (const section of SECTIONS) {
        const element = sectionRefs.current[section.id]
        if (element) {
          const offsetTop = element.offsetTop
          const offsetBottom = offsetTop + element.offsetHeight

          if (scrollPosition >= offsetTop && scrollPosition < offsetBottom) {
            if (activeSection !== section.id) {
              setActiveSection(section.id)
            }
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll)
    handleScroll()

    return () => window.removeEventListener('scroll', handleScroll)
  }, [activeSection])

  const scrollToSection = (sectionId: string) => {
    const element = sectionRefs.current[sectionId]
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
      setActiveSection(sectionId)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Gold Line */}
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-10 md:pt-24 md:pb-12">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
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
            <div className="flex justify-center mb-5 md:mb-6">
              <GoldRule className="w-12" />
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-light text-foreground mb-3">
              Terms of{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                Service
              </span>
            </h1>
            <p className="text-foreground/60 text-sm md:text-base max-w-2xl mx-auto px-4">
              Please read these terms carefully before using our services or website.
            </p>
            <p className="text-foreground/40 text-[10px] mt-3">Last Updated: 2026</p>
          </motion.div>
        </div>
      </section>

      {/* Content Grid */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 pb-24">
        <div className="grid lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Sidebar Navigation - Sticky on desktop */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <p className="text-[9px] uppercase tracking-[0.35em] mb-4 text-foreground/40">
                On this page
              </p>
              <div className="space-y-1.5">
                {SECTIONS.map((section) => {
                  const Icon = section.icon
                  const isActive = activeSection === section.id
                  return (
                    <button
                      key={section.id}
                      onClick={() => scrollToSection(section.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg transition-all duration-200 flex items-center gap-2.5 text-xs ${
                        isActive ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/60'
                      }`}
                      style={isActive ? { background: gold.glow } : {}}
                    >
                      <Icon size={12} className="flex-shrink-0" />
                      <span className="leading-relaxed">{section.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Main Content - with generous spacing between sections */}
          <div className="lg:col-span-3">
            <div className="space-y-20 md:space-y-24">
              {SECTIONS.map((section) => {
                const Icon = section.icon
                return (
                  <motion.div
                    key={section.id}
                    id={section.id}
                    ref={(el) => {
                      sectionRefs.current[section.id] = el
                    }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="scroll-mt-24"
                  >
                    <div className="flex items-center gap-3 mb-6">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: gold.metallic }}
                      >
                        <Icon size={15} className="text-black" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-light text-foreground">
                        {section.title}
                      </h2>
                    </div>

                    <div className="space-y-8 pl-0 md:pl-12">
                      {section.content.map((subsection, idx) => (
                        <div key={idx}>
                          <h3 className="text-sm font-medium text-foreground mb-4">
                            {subsection.subtitle}
                          </h3>
                          <ul className="space-y-3">
                            {subsection.items.map((item, itemIdx) => (
                              <li
                                key={itemIdx}
                                className="flex items-start gap-3 text-sm text-foreground/60 leading-relaxed"
                              >
                                <CheckCircle
                                  size={12}
                                  className="mt-0.5 flex-shrink-0"
                                  style={{ color: gold.light }}
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-8 pb-16">
        <div
          className="rounded-2xl border p-6 md:p-8 lg:p-10"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="max-w-3xl mx-auto text-center">
            <SectionLabel>Contact Us</SectionLabel>
            <h2 className="text-xl md:text-2xl font-light text-foreground mt-2 mb-3">
              Questions About These Terms?
            </h2>
            <p className="text-foreground/60 text-sm mb-6 md:mb-8">
              If you have any questions about these Terms of Service, please contact us.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
              {CONTACT_INFO.map((item, idx) => {
                const Icon = item.icon
                return (
                  <a
                    key={idx}
                    href={item.href}
                    target={item.label === 'Address' ? '_blank' : undefined}
                    rel={item.label === 'Address' ? 'noopener noreferrer' : undefined}
                    className="group flex flex-col items-center gap-2 p-4 rounded-xl transition-all hover:-translate-y-1"
                    style={{ background: gold.glow }}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center transition-all group-hover:scale-110"
                      style={{ background: gold.metallic }}
                    >
                      <Icon size={16} className="text-black" />
                    </div>
                    <span className="text-[9px] uppercase tracking-wider text-foreground/40">
                      {item.label}
                    </span>
                    <span className="text-xs md:text-sm text-foreground/70 group-hover:text-foreground transition-colors break-all text-center">
                      {item.value}
                    </span>
                  </a>
                )
              })}
            </div>

            <p className="text-[9px] md:text-[10px] text-foreground/30">
              By using our services, you acknowledge that you have read, understood, and agree to
              these Terms of Service.
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <section
        className="relative overflow-hidden py-12 md:py-16 border-t"
        style={{ borderColor: gold.border }}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-xl md:text-2xl lg:text-3xl font-light text-foreground mb-3">
              Ready to plan your{' '}
              <span className="italic" style={{ color: gold.light }}>
                event?
              </span>
            </h2>
            <p className="text-foreground/50 text-xs md:text-sm mb-6 max-w-md mx-auto px-4">
              We&apos;d love to hear about your vision and help bring it to life.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center px-4">
              <Link
                href="/contact"
                className="px-5 md:px-6 py-2.5 rounded-full text-[9px] md:text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 text-center"
                style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
              >
                Start a Conversation
              </Link>
              <Link
                href="/portfolio"
                className="px-5 md:px-6 py-2.5 rounded-full text-[9px] md:text-[10px] uppercase tracking-widest border transition-all hover:bg-foreground/5 text-center"
                style={{ borderColor: gold.border }}
              >
                View Our Work
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer Note */}
      <div className="text-center py-4 border-t" style={{ borderColor: gold.border }}>
        <p className="text-[8px] text-foreground/30">
          © {new Date().getFullYear()} Events District. All rights reserved.
        </p>
      </div>
    </main>
  )
}
