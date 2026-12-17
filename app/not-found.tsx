import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Page introuvable',
  description: 'La page demandée n’existe pas ou a été déplacée sur le site officiel de l’ONG EICF.',
  robots: {
    index: false,
    follow: true,
  },
}

export default function NotFound() {
  return (
    <section className="py-32 bg-background min-h-[70vh] flex items-center">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-6">
          <Compass size={32} />
        </div>
        <span className="text-secondary font-bold tracking-wider uppercase text-xs sm:text-sm">
          Erreur 404
        </span>
        <h1 className="text-3xl sm:text-5xl font-heading font-bold text-textDark mt-2 mb-4">
          Page introuvable
        </h1>
        <p className="text-muted text-base leading-relaxed mb-8">
          L’adresse demandée n’existe pas ou a été déplacée. Vous pouvez revenir à l’accueil ou explorer nos projets et réalisations sur le terrain.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-primaryDark text-white font-bold rounded transition-all shadow-xs inline-flex items-center justify-center gap-2 text-sm"
          >
            <ArrowLeft size={16} />
            <span>Retour à l’accueil</span>
          </Link>
          <Link
            href="/projets-actualites"
            className="w-full sm:w-auto px-6 py-3 bg-secondary hover:bg-secondaryHover text-textDark font-bold rounded transition-all shadow-xs inline-flex items-center justify-center gap-2 text-sm"
          >
            <span>Découvrir nos projets</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}
