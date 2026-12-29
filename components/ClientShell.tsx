'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Header } from './Header'
import { Footer } from './Footer'
import { AskEicf } from './AskEicf'
import { SmartSearch } from './SmartSearch'
import { MotionEffects } from './Motion'

export function ClientShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const pathname = usePathname()

  if (pathname?.startsWith('/admin')) {
    return <>{children}</>
  }

  return (
    <>
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>
      <MotionEffects />
      <Header onOpenSearch={() => setSearchOpen(true)} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <AskEicf />
      <SmartSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
