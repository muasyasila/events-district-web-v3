'use client'

import { useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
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
  X,
  Loader2,
} from 'lucide-react'
import { adminFetch } from '@/lib/adminFetch'
import { prepareImageForUpload, readImageUploadResponse } from '@/lib/imageUpload'
import { useGold } from '@/hooks/useGold'
import { sanitizeBlogHtml } from '@/lib/sanitizeHtml'
import { autoEmbedYouTube } from '@/lib/blogEmbeds'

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
  const fileInputRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      Image,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      }),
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
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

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

  const previewHtml = editor ? sanitizeBlogHtml(autoEmbedYouTube(editor.getHTML())) : ''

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
            label="Quote"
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
          className="min-h-[320px] max-h-[640px] max-w-full overflow-x-hidden overflow-y-auto p-3 text-sm text-foreground sm:p-4"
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
                className="blog-preview-content p-4 text-black sm:p-6"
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
        .blog-preview-content { overflow-wrap: anywhere; }
        .blog-preview-content p { margin: 0 0 1em 0; }
        .blog-preview-content h1, .blog-preview-content h2, .blog-preview-content h3 {
          font-weight: 600; margin: 0.75em 0;
        }
        .blog-preview-content ul, .blog-preview-content ol { padding-left: 1.5em; margin: 0 0 1em 0; }
        .blog-preview-content a { color: var(--gold-light); text-decoration: underline; }
        .blog-preview-content img { max-width: 100%; border-radius: 8px; margin: 1em 0; }
        .blog-preview-content iframe { max-width: 100%; }
      `}</style>
    </div>
  )
}
