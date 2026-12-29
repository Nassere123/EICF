import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Back-Office Administration',
  description: 'Espace d’administration sécurisé de l’ONG EICF.',
  alternates: { canonical: '/admin' },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
