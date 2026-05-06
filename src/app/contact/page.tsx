'use client'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-32 text-center">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-foreground/40 hover:text-foreground mb-8">
          <ArrowLeft size={12} /> Back to Home
        </Link>
        <h1 className="text-3xl font-serif italic text-foreground mb-4">Contact Us</h1>
        <p className="text-foreground/60">Quote form and consultation booking will appear here.</p>
      </div>
    </main>
  )
}