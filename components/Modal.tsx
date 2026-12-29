'use client'

import { useEffect, useId, useRef } from 'react'

interface ModalProps {
  open: boolean
  onClose: () => void
  ariaLabel: string
  children: React.ReactNode
  panelClassName?: string
  overlayClassName?: string
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({
  open,
  onClose,
  ariaLabel,
  children,
  panelClassName = '',
  overlayClassName = '',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const labelId = useId()
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const panel = panelRef.current
    const focusables = panel
      ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : []
    const first = focusables[0]
    const targetToFocus = first || panel
    window.setTimeout(() => {
      targetToFocus?.focus()
    }, 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      if (!items.length) {
        e.preventDefault()
        return
      }
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === firstItem || !panel.contains(document.activeElement)) {
          e.preventDefault()
          lastItem.focus()
        }
      } else {
        if (document.activeElement === lastItem || !panel.contains(document.activeElement)) {
          e.preventDefault()
          firstItem.focus()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousActive?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto ${overlayClassName}`}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        tabIndex={-1}
        className={`relative outline-none ${panelClassName}`}
        onClick={(e) => e.stopPropagation()}
      >
        <span id={labelId} className="sr-only">
          {ariaLabel}
        </span>
        {children}
      </div>
    </div>
  )
}
