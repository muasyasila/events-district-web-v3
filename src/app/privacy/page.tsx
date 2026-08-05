'use client'

import React, { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Shield,
  Eye,
  Mail,
  Phone,
  MapPin,
  Lock,
  FileText,
  Database,
  Globe,
  ArrowRight,
  CheckCircle,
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
    id: 'information',
    title: 'Information We Collect',
    icon: Database,
    content: [
      {
        subtitle: 'Personal Information You Provide',
        items: [
          'Name, email address, phone number, and postal address',
          'Event details including date, venue, guest count, and event type',
          'Budget information and service preferences',
          'Photos and inspiration images you share with us',
          'Payment information when booking our services',
          'Communications with our team via email, phone, or WhatsApp',
        ],
      },
    ],
  },
  {
    id: 'usage',
    title: 'How We Use Your Information',
    icon: Eye,
    content: [
      {
        subtitle: 'Primary Uses',
        items: [
          'To provide and deliver our event design services',
          'To process payments and manage bookings',
          'To communicate with you about your event',
          'To send quotes, invoices, and event updates',
          'To improve our website and services',
          'To respond to your inquiries and requests',
        ],
      },
      {
        subtitle: 'Marketing Communications',
        items: [
          'To send you inspiration, tips, and exclusive offers (with your consent)',
          'To share our portfolio and recent work',
          'To notify you about new services and promotions',
          'You can opt out of marketing emails at any time',
        ],
      },
    ],
  },
  {
    id: 'sharing',
    title: 'How We Share Your Information',
    icon: Globe,
    content: [
      {
        subtitle: 'Third-Party Service Providers',
        items: [
          'Payment processors to handle transactions securely',
          'Email service providers for communications',
          'Analytics providers to improve our website',
          'Cloud storage providers to store your data securely',
        ],
      },
      {
        subtitle: 'Legal Requirements',
        items: [
          'To comply with applicable laws and regulations',
          'To respond to lawful requests from public authorities',
          'To protect our rights, privacy, safety, or property',
        ],
      },
      {
        subtitle: 'Business Transfers',
        items: ['In connection with a merger, acquisition, or sale of assets'],
      },
    ],
  },
  {
    id: 'security',
    title: 'Data Security',
    icon: Lock,
    content: [
      {
        subtitle: 'How We Protect Your Data',
        items: [
          'SSL encryption for all data transmitted through our website',
          'Secure servers with firewall protection',
          'Regular security audits and updates',
          'Limited access to personal information by authorized personnel only',
          'Secure payment processing through trusted partners',
        ],
      },
      {
        subtitle: 'Data Retention',
        items: [
          'We retain your information for as long as needed to provide services',
          'Client records are kept for 7 years as required by Kenyan law',
          'You may request deletion of your data at any time',
        ],
      },
    ],
  },
  {
    id: 'rights',
    title: 'Your Privacy Rights',
    icon: Shield,
    content: [
      {
        subtitle: 'Under Kenyan Law (Data Protection Act, 2019)',
        items: [
          'Right to access – Request a copy of your personal data',
          'Right to rectification – Correct inaccurate or incomplete data',
          'Right to erasure – Request deletion of your data ("right to be forgotten")',
          'Right to restrict processing – Limit how we use your data',
          'Right to data portability – Receive your data in a structured format',
          'Right to object – Object to certain types of processing',
          'Right to withdraw consent – Withdraw consent at any time',
        ],
      },
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies & Tracking',
    icon: Eye,
    content: [
      {
        subtitle: 'Types of Cookies We Use',
        items: [
          'Essential cookies – Required for website functionality',
          'Preference cookies – Remember your settings and preferences',
        ],
      },
      {
        subtitle: 'Managing Cookies',
        items: [
          'You can disable cookies through your browser settings',
          'Disabling cookies may affect website functionality',
        ],
      },
    ],
  },
  {
    id: 'children',
    title: "Children's Privacy",
    icon: Shield,
    content: [
      {
        subtitle: 'Age Limitation',
        items: [
          'Our services are not directed to individuals under 18',
          'We do not knowingly collect information from children',
          'If we learn of such collection, we will delete the information promptly',
        ],
      },
    ],
  },
  {
    id: 'international',
    title: 'International Data Transfers',
    icon: Globe,
    content: [
      {
        subtitle: 'Data Location',
        items: [
          'Your information may be transferred to and processed in countries other than Kenya',
          'We use services like payment processors that may store data internationally',
          'We ensure adequate safeguards are in place for such transfers',
        ],
      },
    ],
  },
  {
    id: 'changes',
    title: 'Changes to This Privacy Policy',
    icon: FileText,
    content: [
      {
        subtitle: 'Policy Updates',
        items: [
          'We may update this policy from time to time',
          'Significant changes will be notified via email or website notice',
          'The "Last Updated" date at the top will reflect the latest version',
          'Continued use of our services constitutes acceptance of changes',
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

export default function PrivacyPolicyPage() {
  const [activeSection, setActiveSection] = useState<string>('information')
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
              Privacy{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                Policy
              </span>
            </h1>
            <p className="text-foreground/60 text-sm md:text-base max-w-2xl mx-auto px-4">
              Your privacy is important to us. This policy explains how we collect, use, and protect
              your personal information.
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
              Questions About Your Privacy?
            </h2>
            <p className="text-foreground/60 text-sm mb-6 md:mb-8">
              If you have any questions about this Privacy Policy or how we handle your data, please
              contact our Data Protection Officer.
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
              You also have the right to lodge a complaint with the Office of the Data Protection
              Commissioner (ODPC) in Kenya.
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
