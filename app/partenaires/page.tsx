'use client'

import Link from 'next/link'
import {
  ArrowRight,
  Handshake,
  ShieldCheck,
  Award,
} from 'lucide-react'
import {
  partners,
  images,
} from '@/lib/data'

export default function PartenairesPage() {
  // Séparation en deux voies équilibrées pour le défilement automatique continu
  const lane1Partners = partners.filter((p) => p.category === 'techniques-financiers')
  const lane2Partners = partners.filter((p) => p.category !== 'techniques-financiers')

  // Duplication pour un défilement infini sans coupure (looping continu)
  const duplicatedLane1 = [...lane1Partners, ...lane1Partners, ...lane1Partners]
  const duplicatedLane2 = [...lane2Partners, ...lane2Partners, ...lane2Partners]

  return (
    <>
      {/* HERO SECTION */}
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Accueil</Link>
            <span>/</span>
            <span>Nos partenaires</span>
          </div>

          <span className="inline-block text-secondary font-bold tracking-wider uppercase text-xs sm:text-sm mb-3">
            Écosystème &amp; Alliances Stratégiques
          </span>

          <h1 className="display">
            Agir ensemble pour<br />
            <em>un impact plus grand et durable.</em>
          </h1>

          <p className="lead">
            Notre action s’appuie sur des alliances solides et complémentaires :
            bailleurs multilatéraux, ministères et collectivités, ONG
            opérationnelles et leaders communautaires.
          </p>

          <div className="flex flex-wrap gap-4 mt-8">
            <Link
              href="/appels-a-partenariat"
              className="px-7 py-3.5 bg-secondary hover:bg-secondaryHover text-textDark font-bold rounded-full transition-all shadow-lg inline-flex items-center gap-2 text-sm sm:text-base"
            >
              <Handshake size={17} />
              <span>Consulter les appels à partenariat</span>
            </Link>
            <Link
              href="/contact?type=partenariat"
              className="px-7 py-3.5 bg-white/10 hover:bg-white/20 backdrop-blur border border-white/30 text-white font-semibold rounded-full transition-all inline-flex items-center gap-2 text-sm sm:text-base"
            >
              <span>Proposer une alliance</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION PRINCIPALE : PHOTOS DE TERRAIN & DÉFILEMENT AUTOMATIQUE DES LOGOS */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Cérémonies officielles et missions de terrain avec nos partenaires */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
            <div
              data-reveal
              className="rounded-3xl overflow-hidden bg-white border border-black/5 shadow-md hover:shadow-xl transition-all group flex flex-col"
            >
              <div className="relative h-64 overflow-hidden">
                <img
                  src={images.signatureMinistere}
                  alt="Signature de convention officielle avec les autorités nationales"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 bg-secondary text-textDark px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-sm">
                  Conventions officielles
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl sm:text-2xl font-heading font-bold text-textDark mb-2">
                    Alliances ministérielles &amp; programmes nationaux
                  </h3>
                  <p className="text-muted text-sm sm:text-base leading-relaxed">
                    Signature officielle d’accords-cadres et conventions opérationnelles avec les ministères techniques et les programmes sectoriels de Côte d’Ivoire.
                  </p>
                </div>
                <div className="pt-4 mt-4 border-t border-black/5 flex items-center gap-2 text-xs font-bold text-primary">
                  <ShieldCheck size={16} className="text-secondary" />
                  <span>Alignement complet avec le Plan National de Développement (PND)</span>
                </div>
              </div>
            </div>

            <div
              data-reveal
              className="rounded-3xl overflow-hidden bg-white border border-black/5 shadow-md hover:shadow-xl transition-all group flex flex-col"
            >
              <div className="relative h-64 overflow-hidden">
                <img
                  src={images.missionPartenaires}
                  alt="Supervision conjointe sur le terrain avec les partenaires techniques et financiers"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur text-primary px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-sm inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  Suivi &amp; Redevabilité
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl sm:text-2xl font-heading font-bold text-textDark mb-2">
                    Missions conjointes de supervision de terrain
                  </h3>
                  <p className="text-muted text-sm sm:text-base leading-relaxed">
                    Évaluation conjointe de l’avancement physique et financier et mesure de l’impact des projets directement au contact des communautés avec nos bailleurs.
                  </p>
                </div>
                <div className="pt-4 mt-4 border-t border-black/5 flex items-center gap-2 text-xs font-bold text-primary">
                  <Award size={16} className="text-secondary" />
                  <span>Audits réguliers et reporting aux normes internationales (BM, ONU, UE)</span>
                </div>
              </div>
            </div>
          </div>

          {/* TITRE DE LA SECTION DÉFILEMENT */}
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-secondary font-bold tracking-wider uppercase text-xs">
              Alliances Stratégiques &amp; Bailleurs
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-bold text-textDark mt-2 mb-3">
              Ils soutiennent et financent l’action de l’ONG EICF
            </h2>
            <p className="text-muted text-sm sm:text-base leading-relaxed">
              Bailleurs multilatéraux, coopérations internationales, ministères techniques et agences publiques engagés à nos côtés pour le développement des communautés.
            </p>
          </div>

          {/* DÉFILEMENT AUTOMATIQUE DES LOGOS DE LA DROITE VERS LA GAUCHE (VOIE 1 : Bailleurs & Coopérations) */}
          <div className="space-y-6">
            <div className="marquee-container">
              <div className="marquee-track">
                {duplicatedLane1.map((pt, idx) => (
                  <div
                    key={`${pt.slug}-l1-${idx}`}
                    className="partner-logo-item"
                    title={`${pt.name} — ${pt.type}`}
                  >
                    {pt.logo ? (
                      <img
                        src={pt.logo}
                        alt={pt.name}
                        className="max-h-12 max-w-[150px] w-auto object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-secondary/15 text-primary font-bold text-xs flex items-center justify-center">
                          {pt.short}
                        </div>
                        <span className="font-bold text-xs text-textDark whitespace-nowrap">{pt.name}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* DÉFILEMENT AUTOMATIQUE DES LOGOS DE LA DROITE VERS LA GAUCHE (VOIE 2 : Ministères, Agences & Alliances) */}
            <div className="marquee-container">
              <div className="marquee-track-slow">
                {duplicatedLane2.map((pt, idx) => (
                  <div
                    key={`${pt.slug}-l2-${idx}`}
                    className="partner-logo-item"
                    title={`${pt.name} — ${pt.type}`}
                  >
                    {pt.logo ? (
                      <img
                        src={pt.logo}
                        alt={pt.name}
                        className="max-h-12 max-w-[150px] w-auto object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                          {pt.short}
                        </div>
                        <span className="font-bold text-xs text-textDark whitespace-nowrap">{pt.name}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BANDEAU D'ENGAGEMENT PARTENAIRE */}
      <section className="py-20 bg-primaryDark text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <span className="text-secondary font-bold tracking-wider uppercase text-xs sm:text-sm">
            Mobilisation des Ressources
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-white mt-2 mb-5">
            Vous souhaitez bâtir un partenariat <span className="italic text-secondary">avec l’EICF ?</span>
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
            Découvrez nos projets en phase de conception prêts au déploiement ou contactez notre direction exécutive pour co-construire un programme sur mesure.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/appels-a-partenariat"
              className="px-8 py-4 bg-secondary hover:bg-secondaryHover text-textDark font-bold rounded-full transition-all shadow-xl inline-flex items-center justify-center gap-2"
            >
              <span>Voir les projets à financer</span>
              <ArrowRight size={17} />
            </Link>
            <Link
              href="/contact?type=partenariat"
              className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold rounded-full transition-all inline-flex items-center justify-center"
            >
              <span>Contacter la Direction des Partenariats</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
