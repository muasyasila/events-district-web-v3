'use client'

import { useEffect } from 'react'

export function ProtectImages() {
  useEffect(() => {
    const isProtectedTarget = (target: EventTarget | null) => {
      return target instanceof Element && Boolean(target.closest('.portfolio-protected'))
    }

    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) e.preventDefault()
    }

    const handleDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) e.preventDefault()
    }

    const handleCopy = (e: ClipboardEvent) => {
      if (isProtectedTarget(e.target)) e.preventDefault()
    }

    const handleSelectStart = (e: Event) => {
      if (isProtectedTarget(e.target)) e.preventDefault()
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const isSaveOrPrint = (e.ctrlKey || e.metaKey) && (key === 's' || key === 'p')
      const isDeveloperShortcut =
        e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))

      if (isSaveOrPrint || isDeveloperShortcut || e.key === 'PrintScreen') {
        e.preventDefault()
      }
    }

    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('dragstart', handleDragStart)
    document.addEventListener('copy', handleCopy)
    document.addEventListener('cut', handleCopy)
    document.addEventListener('selectstart', handleSelectStart)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('dragstart', handleDragStart)
      document.removeEventListener('copy', handleCopy)
      document.removeEventListener('cut', handleCopy)
      document.removeEventListener('selectstart', handleSelectStart)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return null
}
