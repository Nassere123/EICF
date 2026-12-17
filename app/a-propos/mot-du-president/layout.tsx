import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Mot du Président Fondateur — BROU N’guessan Albert',
  description:
    'Message officiel de M. BROU N’guessan Albert, Président Fondateur de l’ONG EICF depuis le 1er février 2008 : vision fondatrice, solidarité et engagements au service des communautés en Côte d’Ivoire.',
  alternates: {
    canonical: '/a-propos/mot-du-president',
  },
  openGraph: {
    title: 'Mot du Président Fondateur | ONG EICF',
    description:
      'Découvrez le message institutionnel complet du Président Fondateur de l’ONG EICF, engagée depuis 2008 en Côte d’Ivoire.',
    url: '/a-propos/mot-du-president',
    images: ['/images/president.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mot du Président Fondateur | ONG EICF',
    description:
      'Message officiel de M. BROU N’guessan Albert, Président Fondateur de l’ONG EICF depuis 2008.',
    images: ['/images/president.jpeg'],
  },
}

export default function MotDuPresidentLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
