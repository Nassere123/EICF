import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Droplets,
  GraduationCap,
  Users,
  ShieldCheck,
} from 'lucide-react'
import { InteractiveMap } from '@/components/InteractiveMap'

export const metadata: Metadata = {
  title: 'Cartographie des Interventions & Traçabilité Géographique',
  description:
    'Visualisez la cartographie interactive des projets et réalisations physiques de l’ONG EICF à travers 11 régions de Côte d’Ivoire : Hambol, Bounkani, Bagoué, San Pédro, Tonkpi, Folon, etc.',
  alternates: {
    canonical: '/cartographie',
  },
  openGraph: {
    url: '/cartographie',
    title: 'Cartographie des Interventions | ONG EICF',
    description:
      'Traçabilité géographique complète des réalisations d’EICF au niveau des départements, sous-préfectures et villages bénéficiaires.',
  },
}

export default function CartographiePage() {
  const traceabilityExamples = [
    {
      domain: 'Eau & Assainissement (PASEA)',
      icon: <Droplets size={18} />,
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      tag: 'Banque mondiale / Min. Hydraulique',
      path: 'Hambol → Katiola → 10 villages',
      highlight: '788 latrines certifiées & 9 TPE accompagnées (8 400 bénéficiaires)',
    },
    {
      domain: 'Éducation & Réinsertion (CLEF)',
      icon: <GraduationCap size={18} />,
      color: 'bg-blue-50 text-blue-800 border-blue-200',
      tag: 'UNICEF / DRENA San Pédro',
      path: 'San Pédro → Campements ruraux',
      highlight: '120 classes passerelles · 2 665 enfants déscolarisés réintégrés',
    },
    {
      domain: 'Insertion des Jeunes (PEJEDEC II & III)',
      icon: <Users size={18} />,
      color: 'bg-amber-50 text-amber-800 border-amber-200',
      tag: 'Banque mondiale / BCP-Emploi & AEJ',
      path: 'Bagoué & Agnéby-Tiassa → 5 départements',
      highlight: '85 groupes AVEC · 6 050 jeunes formés, équipés et insérés',
    },
    {
      domain: 'Paix & Cohésion Pastorale (GIZ & PNUD)',
      icon: <ShieldCheck size={18} />,
      color: 'bg-purple-50 text-purple-800 border-purple-200',
      tag: 'PNUD / Coopération Allemande GIZ',
      path: 'Tonkpi, Cavally & Bounkani → Zones frontalières',
      highlight: '32 comités de paix · 12 700 acteurs communautaires mobilisés',
    },
  ]

  return (
    <>
      {/* HERO SECTION */}
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Accueil</Link>
            <span>/</span>
            <span>Cartographie des interventions</span>
          </div>

          <span className="inline-block text-secondary font-bold tracking-wider uppercase text-xs sm:text-sm mb-3">
            Système d’Information Géographique &amp; Traçabilité Terrain
          </span>

          <h1 className="display">
            Cartographie opérationnelle<br />
            <em>des interventions de l’ONG EICF.</em>
          </h1>

          <p className="lead">
            Naviguez à travers les 11 régions de Côte d’Ivoire couvertes depuis 18 ans, découvrez nos départements,
            sous-préfectures et villages d’intervention, et inspectez les réalisations physiques concrètes adossées à
            chaque convention bailleur.
          </p>
        </div>
      </section>

      {/* SECTION PRINCIPALE */}
      <section className="py-16 bg-background">
        <div className="container space-y-12">
          {/* EXEMPLES DE TRAÇABILITÉ OPÉRATIONNELLE DU RAPPORT D'AUDIT */}
          <div>
            <div className="mb-6">
              <span className="text-secondaryText font-bold tracking-wider uppercase text-xs">
                Traçabilité &amp; Réalisations Physiques Vérifiables (Audit EICF Pages 6-7)
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">
                De la convention bailleur jusqu’à l’ouvrage communautaire
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {traceabilityExamples.map((ex, i) => (
                <div
                  key={i}
                  className="bg-white p-5 rounded-2xl border border-border shadow-xs hover:border-secondary transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 ${ex.color}`}>
                        {ex.icon}
                        <span>{ex.domain}</span>
                      </span>
                    </div>

                    <span className="text-xs font-bold text-muted block mb-1">
                      {ex.tag}
                    </span>
                    <strong className="text-xs font-mono text-primary block mb-2">
                      {ex.path}
                    </strong>
                    <p className="text-xs text-textDark/90 font-medium leading-relaxed">
                      {ex.highlight}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CARTE INTERACTIVE LEAFLET OPENSTREETMAP */}
          <InteractiveMap showTitle={false} />
        </div>
      </section>
    </>
  )
}
