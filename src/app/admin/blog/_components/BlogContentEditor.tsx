'use client'

import { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableRow } from '@tiptap/extension-table-row'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import {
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
  Code2,
  X,
  Loader2,
  TextQuote,
  Copy,
  CodeXml,
} from 'lucide-react'
import { adminFetch } from '@/lib/adminFetch'
import { prepareImageForUpload, readImageUploadResponse } from '@/lib/imageUpload'
import { useGold } from '@/hooks/useGold'
import { sanitizeBlogHtml } from '@/lib/sanitizeHtml'
import { autoEmbedSocial } from '@/lib/blogEmbeds'

// Mirrors the toolbar/editor pattern already established in
// src/components/admin/newsletter/CampaignEditorModal.tsx, extended with a
// Link extension (blog posts need hyperlinks in body copy; campaigns didn't
// wire one up explicitly). StarterKit v3 registers its own default Link
// internally, so it's disabled here (`link: false`) in favor of this
// explicitly-configured instance.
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

interface BlogContentEditorProps {
  initialContent: string
  onChange: (html: string) => void
}

export function BlogContentEditor({ initialContent, onChange }: BlogContentEditorProps) {
  const gold = useGold()
  const [uploadingImage, setUploadingImage] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [showHtmlSource, setShowHtmlSource] = useState(false)
  const [rawHtml, setRawHtml] = useState(initialContent)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lastEditorHtmlRef = useRef(initialContent)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      Image,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    // Set once at mount from whatever the page already loaded - this editor
    // is only ever mounted after the parent's own load/loading gate, so it
    // never needs to re-sync content on prop changes the way the reusable
    // newsletter modal does.
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: 'blog-editor-content' },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      lastEditorHtmlRef.current = html
      setRawHtml(html)
      onChange(html)
    },
  })

  useEffect(() => {
    if (editor && !showHtmlSource && initialContent !== lastEditorHtmlRef.current) {
      lastEditorHtmlRef.current = initialContent
      editor.commands.setContent(initialContent, { emitUpdate: false })
    }
  }, [initialContent, editor, showHtmlSource])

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
      formData.append('folder', 'blog')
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

  function insertPresetBlock(html: string) {
    if (!editor) return
    editor.chain().focus().insertContent(html).run()
  }

  function insertTablePreset() {
    if (!editor) return
    editor.chain().focus().insertTable({ rows: 4, cols: 2, withHeaderRow: true }).run()
  }

  function handleHtmlSourceChange(value: string) {
    setRawHtml(value)
    if (editor) {
      lastEditorHtmlRef.current = value
      editor.commands.setContent(value, { emitUpdate: true })
    }
    onChange(value)
  }

  function handleInsertHtmlSnippet() {
    if (!editor) return

    const htmlSnippet = window.prompt(
      'Paste HTML you want to insert between your text. Keep it simple and ideally use inline styles or the blog-safe classes; avoid a full raw <style> block because the editor sanitizes custom CSS.',
      '<table>\n  <tr>\n    <th>Service</th>\n    <th>Price</th>\n  </tr>\n  <tr>\n    <td>Wedding Decor</td>\n    <td>KES 120,000</td>\n  </tr>\n</table>'
    )

    if (htmlSnippet === null) return
    const trimmedSnippet = htmlSnippet.trim()
    if (!trimmedSnippet) {
      toast.error('Add some HTML before inserting it')
      return
    }

    editor.chain().focus().insertContent(trimmedSnippet).run()
    toast.success('HTML snippet inserted')
  }

  function handleInsertSocialUrl(platform: string) {
    if (!editor) return

    const examples: Record<string, string> = {
      youtube: 'https://www.youtube.com/watch?v=',
      instagram: 'https://www.instagram.com/reel/',
      facebook: 'https://www.facebook.com/your-page/posts/',
      pinterest: 'https://www.pinterest.com/pin/',
      x: 'https://x.com/your-account/status/',
      tiktok: 'https://www.tiktok.com/@account/video/',
    }
    const socialUrl = window.prompt(
      'Paste a YouTube, Instagram, Facebook, Pinterest, X/Twitter, or TikTok URL. Keep it on its own line for automatic embedding.',
      examples[platform] || examples.youtube
    )
    if (socialUrl === null) return

    const trimmedUrl = socialUrl.trim()
    if (!trimmedUrl) {
      toast.error('Add a social URL before inserting it')
      return
    }

    editor.chain().focus().insertContent(`<p>${trimmedUrl}</p>`).run()
    toast.success('Social link inserted; it will render as an embed')
  }

  async function handleCopyArticle() {
    if (!editor) return

    const html = editor.getHTML()
    const plainText = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(
        /<\/?(p|div|li|ul|ol|h[1-6]|blockquote|table|tr|td|th|thead|tbody|tfoot|section|article|figure|figcaption)[^>]*>/gi,
        '\n'
      )
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

    try {
      await navigator.clipboard.writeText(plainText)
      toast.success('Full article copied to clipboard')
    } catch {
      toast.error('Copy failed. Please try again.')
    }
  }

  const previewHtml = editor ? sanitizeBlogHtml(autoEmbedSocial(editor.getHTML())) : ''

  return (
    <div className="min-w-0 max-w-full">
      <div
        className="min-w-0 overflow-hidden rounded-xl border"
        style={{ borderColor: gold.colors.border }}
      >
        <div
          className="flex min-w-0 flex-wrap items-center gap-0.5 border-b p-1.5"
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
            label="Quote: turn this paragraph into a quote"
          >
            <Quote size={14} />
          </ToolbarButton>
          <ToolbarButton onClick={toggleLink} active={editor?.isActive('link')} label="Link">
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
          <div className="min-w-0 flex-1" />
          <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} label="Undo">
            <Undo2 size={14} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} label="Redo">
            <Redo2 size={14} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              insertPresetBlock(`
              <div class="blog-safe-split">
                <div class="blog-safe-card blog-safe-spotlight">
                  <p class="blog-safe-kicker">Design note</p>
                  <h3>Premium detail</h3>
                  <p>Add a short highlight here with a polished, editorial feel.</p>
                </div>
                <div class="blog-safe-card">
                  <p class="blog-safe-kicker">What changes</p>
                  <p>Use this for a supporting explanation, an example, or a quick contrast.</p>
                </div>
              </div>
            `)
            }
            label="Split: add two boxes side by side"
          >
            <span className="text-[10px] font-bold">Split</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              insertPresetBlock(`
              <div class="blog-safe-stat-grid">
                <div class="blog-safe-card blog-safe-spotlight">
                  <div class="blog-safe-stat">150+</div>
                  <div class="blog-safe-label">Events styled</div>
                </div>
                <div class="blog-safe-card">
                  <div class="blog-safe-stat">10+</div>
                  <div class="blog-safe-label">Years of experience</div>
                </div>
                <div class="blog-safe-card">
                  <div class="blog-safe-stat">1 team</div>
                  <div class="blog-safe-label">From concept to final setup</div>
                </div>
              </div>
            `)
            }
            label="Stats: add boxes for numbers or facts"
          >
            <span className="text-[10px] font-bold">Stats</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              insertPresetBlock(`
              <blockquote class="blog-safe-quote">
                &#8220;A beautifully planned event feels effortless because every detail has been considered.&#8221;
              </blockquote>
            `)
            }
            label="Styled quote: add a designed quote box"
          >
            <TextQuote size={14} />
          </ToolbarButton>
          <ToolbarButton onClick={insertTablePreset} label="Insert a clean comparison table">
            <span className="text-[10px] font-bold">Table</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={handleInsertHtmlSnippet}
            label="Insert raw HTML snippet between text"
          >
            <CodeXml size={14} />
          </ToolbarButton>
          <select
            defaultValue=""
            aria-label="Insert embedded media"
            onChange={(event) => {
              if (event.target.value) handleInsertSocialUrl(event.target.value)
              event.currentTarget.value = ''
            }}
            className="h-8 rounded-lg border bg-transparent px-2 text-[10px] font-bold text-foreground/60 outline-none"
            style={{ borderColor: gold.colors.border }}
          >
            <option value="" disabled>
              Media...
            </option>
            <option value="youtube">YouTube video</option>
            <option value="instagram">Instagram post</option>
            <option value="facebook">Facebook post</option>
            <option value="pinterest">Pinterest pin</option>
            <option value="x">X / Twitter post</option>
            <option value="tiktok">TikTok video</option>
          </select>
          <ToolbarButton onClick={handleCopyArticle} label="Copy full article text">
            <Copy size={14} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => setShowHtmlSource((prev) => !prev)}
            active={showHtmlSource}
            label="Toggle HTML/CSS source"
          >
            <Code2 size={14} />
          </ToolbarButton>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelect}
          className="hidden"
        />

        {showHtmlSource ? (
          <div className="p-3 sm:p-4">
            <textarea
              value={rawHtml}
              onChange={(event) => handleHtmlSourceChange(event.target.value)}
              spellCheck={false}
              className="min-h-[320px] w-full resize-y rounded-xl border bg-background p-3 font-mono text-xs text-foreground outline-none"
              style={{ borderColor: gold.colors.border }}
              placeholder="Paste HTML and CSS here. Scripts, event handlers, and unsafe CSS are automatically removed."
            />
            <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-foreground/50">
              HTML + CSS only. Scripts are blocked.
            </p>
          </div>
        ) : (
          <EditorContent
            editor={editor}
            className="min-h-[320px] max-h-[640px] max-w-full overflow-x-hidden overflow-y-auto p-3 text-sm text-foreground sm:p-4"
          />
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowPreview(true)}
        className="mt-2 text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
        style={{ borderColor: gold.colors.border }}
      >
        <Eye size={10} className="inline mr-1" /> Preview
      </button>

      <AnimatePresence>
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
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white p-4">
                <h3 className="min-w-0 text-sm font-medium leading-snug text-black">
                  Preview - as the sanitized HTML will render on the public post
                </h3>
                <button
                  onClick={() => setShowPreview(false)}
                  className="p-1 rounded-full hover:bg-black/5"
                >
                  <X size={18} className="text-black/50" />
                </button>
              </div>
              <div
                className="blog-content blog-preview-content p-4 text-black sm:p-6"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .blog-editor-content { outline: none; overflow-wrap: anywhere; }
        .blog-editor-content p { margin: 0 0 0.75em 0; }
        .blog-editor-content h1, .blog-editor-content h2, .blog-editor-content h3 {
          font-weight: 600; margin: 0.5em 0;
        }
        .blog-editor-content ul, .blog-editor-content ol { padding-left: 1.5em; margin: 0 0 0.75em 0; }
        .blog-editor-content a { color: var(--gold-light); text-decoration: underline; }
        .blog-editor-content img { max-width: 100%; border-radius: 8px; margin: 0.5em 0; }
        .blog-editor-content blockquote { border-left: 3px solid var(--gold-border); padding-left: 1em; margin: 0.5em 0; opacity: 0.8; }
        .blog-editor-content table { width: 100%; border-collapse: collapse; margin: 1em 0; border: 1px solid var(--gold-border); }
        .blog-editor-content th, .blog-editor-content td { border: 1px solid var(--gold-border); padding: 0.7em 0.8em; text-align: left; }
        .blog-editor-content th { background: rgba(var(--gold-light), 0.08); }
        .blog-preview-content { overflow-wrap: anywhere; }
        .blog-preview-content p { margin: 0 0 1em 0; }
        .blog-preview-content h1, .blog-preview-content h2, .blog-preview-content h3 {
          font-weight: 600; margin: 0.75em 0;
        }
        .blog-preview-content ul, .blog-preview-content ol { padding-left: 1.5em; margin: 0 0 1em 0; }
        .blog-preview-content a { color: var(--gold-light); text-decoration: underline; }
        .blog-preview-content img { max-width: 100%; border-radius: 8px; margin: 1em 0; }
        .blog-preview-content iframe { max-width: 100%; }
        .blog-preview-content table { width: 100%; border-collapse: collapse; margin: 1.5em 0; border: 1px solid var(--gold-border); }
        .blog-preview-content th, .blog-preview-content td { border: 1px solid var(--gold-border); padding: 0.8em 1em; text-align: left; }
        .blog-preview-content th { background: rgba(var(--gold-light), 0.08); }
      `}</style>
    </div>
  )
}
