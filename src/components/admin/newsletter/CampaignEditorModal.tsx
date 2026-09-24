'use client'

import { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { prepareImageForUpload, readImageUploadResponse } from '@/lib/imageUpload'
import { useGold } from '@/hooks/useGold'
import { wrapInEmailTemplate } from '@/lib/emailStyles'
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { NewsletterCampaign } from '@/types/newsletter'
import {
  X,
  Bold,
  Italic,
  Underline,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Link2,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Eye,
  Calendar,
  Check,
  Loader2,
} from 'lucide-react'

// ─── Quick-start templates ────────────────────────────────────────────────
const EMAIL_EXAMPLES: Record<string, { name: string; subject: string; html: string }> = {
  welcome: {
    name: 'Welcome Email',
    subject: 'Welcome to Events District! 🎉',
    html: `<h1>Welcome to Events District!</h1><p>Hi {{name}},</p><p>Thank you for joining our community of event lovers.</p><p>Here's what you can expect:</p><ul><li>Monthly design inspiration</li><li>Expert planning tips</li><li>Exclusive offers</li></ul><p>Check out our <a href="https://eventsdistrict.co.ke/portfolio">portfolio</a> to see our work.</p><p>- The Events District Team</p>`,
  },
  monthly_inspiration: {
    name: 'Monthly Inspiration',
    subject: '✨ Monthly Event Inspiration',
    html: `<h1>Monthly Inspiration</h1><p>Hi {{name}},</p><p>Here are 5 stunning event ideas to inspire your next celebration:</p><ol><li><strong>Hanging Florals</strong> – Create a magical canopy</li><li><strong>Gold Geometric Arches</strong> – Modern &amp; timeless</li><li><strong>Candlelit Aisles</strong> – Romantic &amp; intimate</li><li><strong>Luxury Lounge Areas</strong> – Comfort meets style</li><li><strong>Suspended Lighting</strong> – Dramatic &amp; elegant</li></ol><p>Ready to bring your vision to life? <a href="https://eventsdistrict.co.ke/contact">Book a consultation</a></p><p>- The Events District Team</p>`,
  },
  promotion: {
    name: 'Special Offer',
    subject: '🎁 Exclusive Offer for You',
    html: `<h1>Special Offer</h1><p>Hi {{name}},</p><p>We're offering <strong>10% off</strong> all wedding packages for our newsletter subscribers!</p><p>Use code: <strong>NEWSLETTER10</strong></p><p><a href="https://eventsdistrict.co.ke/quote">Get Your Quote Now</a></p><p>Valid until {{expires_at}}</p><p>- The Events District Team</p>`,
  },
}

const PLACEHOLDERS = [
  { key: '{{name}}', description: 'Subscriber name' },
  { key: '{{email}}', description: 'Subscriber email' },
  { key: '{{unsubscribe_link}}', description: 'Unsubscribe link' },
  { key: '{{expires_at}}', description: 'Expiration date' },
]

// Cosmetic-only preview substitution - the real send path uses the
// server-only src/lib/emailPlaceholders.ts (which signs a real unsubscribe
// token), never this. This just makes the preview readable.
function previewSubstitute(html: string): string {
  return html
    .replace(/\{\{name\}\}/g, 'Jane Doe')
    .replace(/\{\{email\}\}/g, 'jane@example.com')
    .replace(
      /\{\{unsubscribe_link\}\}/g,
      'https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=jane@example.com&token=preview'
    )
    .replace(/\{\{expires_at\}\}/g, new Date().toLocaleDateString())
    .replace(/\{\{site_name\}\}/g, 'Events District')
    .replace(/\{\{support_email\}\}/g, 'hello@eventsdistrict.co.ke')
    .replace(/\{\{phone\}\}/g, '+254 768 842 000')
}

function formatForDatetimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Values read back from the DB need parseDbTimestamp() (see timestampUtils.ts)
// - a plain `new Date(dbValue)` silently shifts by the browser's UTC offset.
function toDatetimeLocal(dbValue: string | null): string {
  if (!dbValue) return ''
  return formatForDatetimeInput(parseDbTimestamp(dbValue))
}

const timeZoneLabel = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' })
  .formatToParts(new Date())
  .find((part) => part.type === 'timeZoneName')?.value

interface CampaignEditorModalProps {
  open: boolean
  campaign: NewsletterCampaign | null
  onClose: () => void
  onSaved: () => void
}

function ToolbarButton({
  onClick,
  active,
  disabled,
  label,
  children,
}: {
  onClick: () => void
  active?: boolean
  disabled?: boolean
  label: string
  children: React.ReactNode
}) {
  const gold = useGold()
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
        active ? 'text-black' : 'text-foreground/60 hover:bg-foreground/10'
      }`}
      style={active ? gold.getMetallicStyle() : undefined}
    >
      {children}
    </button>
  )
}

export function CampaignEditorModal({
  open,
  campaign,
  onClose,
  onSaved,
}: CampaignEditorModalProps) {
  const gold = useGold()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [scheduledFor, setScheduledFor] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [StarterKit, Image],
    content: '',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'newsletter-editor-content',
      },
    },
  })

  useEffect(() => {
    if (!open) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets local form state to match whichever campaign the modal was opened for
    setName(campaign?.name || '')
    setSubject(campaign?.subject || '')
    setScheduledFor(toDatetimeLocal(campaign?.scheduled_for || null))
    editor?.commands.setContent(campaign?.html_content || '')
  }, [open, campaign, editor])

  if (!open) return null

  function loadExample(key: string) {
    const example = EMAIL_EXAMPLES[key]
    if (!example) return
    setSubject(example.subject)
    editor?.commands.setContent(example.html)
  }

  function insertPlaceholder(key: string) {
    editor?.chain().focus().insertContent(key).run()
  }

  function toggleLink() {
    if (!editor) return
    const previousUrl = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Link URL', previousUrl || 'https://')
    if (url === null) return
    if (url === '') {
      editor.chain().focus().unsetLink().run()
      return
    }
    editor.chain().focus().setLink({ href: url }).run()
  }

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !editor) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    setUploadingImage(true)
    try {
      const preparedFile = await prepareImageForUpload(file, 'content')
      const formData = new FormData()
      formData.append('file', preparedFile)
      formData.append('folder', 'newsletter')
      formData.append('preset', 'content')

      const res = await adminFetch('/api/upload', { method: 'POST', body: formData })
      const result = await readImageUploadResponse(res)

      if (!res.ok || !result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload image')
      }

      editor.chain().focus().setImage({ src: result.url }).run()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload image')
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSave(schedule: boolean) {
    if (!editor) return
    const htmlContent = editor.getHTML()

    if (!subject.trim() || !htmlContent || editor.isEmpty) {
      toast.error('Subject and email content are required')
      return
    }

    if (schedule && !scheduledFor) {
      toast.error('Pick a date and time to schedule for')
      return
    }

    const scheduleIso = schedule && scheduledFor ? new Date(scheduledFor).toISOString() : null
    const isFutureSchedule = scheduleIso ? new Date(scheduleIso) > new Date() : false

    setSaving(true)
    try {
      if (campaign) {
        const { error } = await supabase
          .from('newsletter_campaigns')
          .update({
            name: name || subject.slice(0, 50),
            subject,
            html_content: htmlContent,
            status: isFutureSchedule ? 'scheduled' : 'draft',
            scheduled_for: isFutureSchedule ? scheduleIso : null,
          })
          .eq('id', campaign.id)

        if (error) throw error
        toast.success(isFutureSchedule ? 'Campaign scheduled' : 'Campaign saved as draft')
      } else {
        // Direct-to-Supabase, same as the edit branch above - matches this
        // codebase's admin-CRUD pattern (RLS is the boundary, not a Route
        // Handler). A server Route Handler using the anon-key client (no
        // forwarded admin session) can't satisfy an is_admin_secure()-gated
        // INSERT policy on newsletter_campaigns, which is why this doesn't
        // go through an API route.
        const { error } = await supabase.from('newsletter_campaigns').insert({
          name: name || subject.slice(0, 50),
          subject,
          html_content: htmlContent,
          status: isFutureSchedule ? 'scheduled' : 'draft',
          scheduled_for: isFutureSchedule ? scheduleIso : null,
          sent_count: 0,
          open_count: 0,
        })

        if (error) throw error
        toast.success(isFutureSchedule ? 'Campaign scheduled' : 'Campaign saved as draft')
      }

      onSaved()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save campaign')
    } finally {
      setSaving(false)
    }
  }

  const previewHtml = editor
    ? sanitizeEmailHtml(
        wrapInEmailTemplate(previewSubstitute(editor.getHTML()), subject || 'Preview')
      )
    : ''

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background border"
          style={{ borderColor: gold.colors.border }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="border-b p-4 flex items-center justify-between sticky top-0 bg-background z-10"
            style={{ borderColor: gold.colors.border }}
          >
            <h2 className="text-lg font-light text-foreground">
              {campaign ? 'Edit Campaign' : 'New Campaign'}
            </h2>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-foreground/10">
              <X size={18} className="text-foreground/50" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="text-xs text-foreground/50 mb-2 block">Quick Start Templates</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(EMAIL_EXAMPLES).map(([key, example]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => loadExample(key)}
                    className="text-[9px] px-3 py-1.5 rounded-full border text-foreground/60 hover:text-foreground transition-all"
                    style={{ borderColor: gold.colors.border }}
                  >
                    {example.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Campaign Name</label>
              <input
                type="text"
                placeholder="e.g., June Newsletter (internal label only)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
              />
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Subject Line *</label>
              <input
                type="text"
                placeholder="e.g., ✨ Monthly Inspiration for June"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                required
              />
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Placeholders</label>
              <div className="flex flex-wrap gap-2">
                {PLACEHOLDERS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => insertPlaceholder(p.key)}
                    className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                    style={{ borderColor: gold.colors.border }}
                    title={p.description}
                  >
                    {p.key}
                  </button>
                ))}
              </div>
              <p className="text-[9px] text-foreground/30 mt-1">
                An unsubscribe link is always added automatically, even if you don&apos;t insert
                one.
              </p>
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Email Content *</label>
              <div
                className="rounded-xl border overflow-hidden"
                style={{ borderColor: gold.colors.border }}
              >
                <div
                  className="flex items-center gap-0.5 p-1.5 border-b flex-wrap"
                  style={{ borderColor: gold.colors.border }}
                >
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleBold().run()}
                    active={editor?.isActive('bold')}
                    label="Bold"
                  >
                    <Bold size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleItalic().run()}
                    active={editor?.isActive('italic')}
                    label="Italic"
                  >
                    <Italic size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleUnderline().run()}
                    active={editor?.isActive('underline')}
                    label="Underline"
                  >
                    <Underline size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                    active={editor?.isActive('heading', { level: 2 })}
                    label="Heading"
                  >
                    <Heading2 size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleBulletList().run()}
                    active={editor?.isActive('bulletList')}
                    label="Bullet list"
                  >
                    <List size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                    active={editor?.isActive('orderedList')}
                    label="Numbered list"
                  >
                    <ListOrdered size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                    active={editor?.isActive('blockquote')}
                    label="Quote"
                  >
                    <Quote size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={toggleLink}
                    active={editor?.isActive('link')}
                    label="Link"
                  >
                    <Link2 size={14} />
                  </ToolbarButton>
                  <ToolbarButton
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    label="Insert image"
                  >
                    {uploadingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <ImageIcon size={14} />
                    )}
                  </ToolbarButton>
                  <div className="flex-1" />
                  <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} label="Undo">
                    <Undo2 size={14} />
                  </ToolbarButton>
                  <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} label="Redo">
                    <Redo2 size={14} />
                  </ToolbarButton>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />

                <EditorContent
                  editor={editor}
                  className="p-4 min-h-[220px] max-h-[400px] overflow-y-auto text-sm text-foreground"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="mt-2 text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                style={{ borderColor: gold.colors.border }}
              >
                <Eye size={10} className="inline mr-1" /> Preview
              </button>
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">
                Schedule (Optional){' '}
                {timeZoneLabel && (
                  <span className="text-foreground/30">Times are in {timeZoneLabel}</span>
                )}
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  min={formatForDatetimeInput(new Date())}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="flex-1 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                />
                <span className="text-[10px] text-foreground/30 whitespace-nowrap">
                  Leave blank to save as draft
                </span>
              </div>
              {scheduledFor && (
                <p className="text-[10px] text-foreground/40 mt-1.5">
                  Will send{' '}
                  {new Date(scheduledFor).toLocaleString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                style={{ borderColor: gold.colors.border }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(Boolean(scheduledFor))}
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
                style={gold.getMetallicStyle()}
              >
                {saving ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : scheduledFor ? (
                  <Calendar size={12} />
                ) : (
                  <Check size={12} />
                )}
                {scheduledFor ? 'Schedule' : 'Save Draft'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {showPreview && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowPreview(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <h3 className="text-sm font-medium text-black">
                Preview: how it will render for recipients
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="p-1 rounded-full hover:bg-black/5"
              >
                <X size={18} className="text-black/50" />
              </button>
            </div>
            <div
              className="bg-[#F3F3F3] text-[#242424]"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </motion.div>
        </motion.div>
      )}

      <style>{`
        .newsletter-editor-content { outline: none; }
        .newsletter-editor-content p { margin: 0 0 0.75em 0; }
        .newsletter-editor-content h1, .newsletter-editor-content h2, .newsletter-editor-content h3 {
          font-weight: 600; margin: 0.5em 0;
        }
        .newsletter-editor-content ul, .newsletter-editor-content ol { padding-left: 1.5em; margin: 0 0 0.75em 0; }
        .newsletter-editor-content a { color: var(--gold-light); text-decoration: underline; }
        .newsletter-editor-content img { max-width: 100%; border-radius: 8px; margin: 0.5em 0; }
        .newsletter-editor-content blockquote { border-left: 3px solid var(--gold-border); padding-left: 1em; margin: 0.5em 0; opacity: 0.8; }
      `}</style>
    </AnimatePresence>
  )
}
