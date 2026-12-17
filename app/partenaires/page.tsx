'use client'

import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Handshake,
  ShieldCheck,
  Award,
} from 'lucide-react'
import {
  images,
} from '@/lib/data'

interface PartnerItem {
  name: string
  logo?: string
  text?: string
  url?: string
}

export default function PartenairesPage() {
  // Niveau 1 : Partenaires techniques et financiers
  const level1Partners: PartnerItem[] = [
    { name: 'USAID', logo: '/images/partenaires/usaid.png', url: 'https://www.usaid.gov' },
    { name: 'The World Bank', logo: '/images/partenaires/banque-mondiale.png', url: 'https://www.banquemondiale.org' },
    { name: 'PNUD', logo: '/images/partenaires/pnud.png', url: 'https://www.undp.org/fr/cote-divoire' },
    { name: 'UNICEF', logo: '/images/partenaires/unicef.png', url: 'https://www.unicef.org/cotedivoire' },
    { name: 'Union européenne', logo: '/images/partenaires/union-europeenne.png', url: 'https://www.eeas.europa.eu/delegations/c%C3%B4te-divoire_fr' },
    { name: 'AFD', logo: '/images/partenaires/afd.png', url: 'https://www.afd.fr' },
    { name: 'GIZ', logo: '/images/partenaires/giz.png', url: 'https://www.giz.de' },
    { name: 'UNFPA', logo: '/images/partenaires/unfpa.png', url: 'https://cotedivoire.unfpa.org' },
  ]

  // Niveau 2 : Partenaires institutionnels
  const level2Partners: PartnerItem[] = [
    { name: 'Primature de Côte d’Ivoire', logo: '/images/partenaires/primature.png', url: 'https://primature.ci' },
    { name: 'Ministère de la Femme, de la Famille et de l’Enfant (MFFE)', logo: '/images/partenaires/mffe.png', url: 'https://famille.gouv.ci' },
    { name: 'Ministère de la Cohésion Nationale, de la Solidarité et de la Lutte contre la Pauvreté (MCNSLP)', logo: '/images/partenaires/mcnslp.png', url: 'https://www.solidarite.gouv.ci' },
    { name: 'Ministère de la Santé, de l’Hygiène Publique et de la Couverture Maladie Universelle (MSHPCMU)', logo: '/images/partenaires/mshpcmu.png', url: 'https://www.sante.gouv.ci' },
    { name: 'Ministère de l’Éducation Nationale, de l’Alphabétisation et de l’Enseignement Technique (MENA)', logo: '/images/partenaires/mena.png', url: 'https://www.education.gouv.ci' },
    { name: 'Ministère de l’Hydraulique, de l’Assainissement et de la Salubrité (MINHAS)', logo: '/images/partenaires/minhas.png', url: 'https://salubrite.gouv.ci' },
    { name: 'Ministère de la Promotion de la Jeunesse, de l’Emploi des Jeunes et du Service Civique (MPJEJSC)', logo: '/images/partenaires/mpjejsc.png', url: 'https://jeunesse.gouv.ci' },
    { name: 'PEJEDEC — Projet Emploi Jeune et Développement des Compétences', logo: '/images/partenaires/pejedec.png', url: 'https://pejedec.org' },
    { name: 'BCP-Emploi', logo: '/images/partenaires/bcp-emploi.png', url: 'https://www.bcpemploici.org' },
  ]

  // Niveau 3 : Partenaires opérationnels et communautaires
  const level3Partners: PartnerItem[] = [
    { name: 'Leaders et comités villageois', text: 'Leaders et comités villageois' },
    { name: 'Organisations communautaires', text: 'Organisations communautaires' },
    { name: 'Groupements de femmes et de jeunes', text: 'Groupements de femmes et de jeunes' },
    { name: 'Comités de paix et de médiation', text: 'Comités de paix et de médiation' },
    { name: 'Associations villageoises AVEC', text: 'Caisses d’épargne villageoise (AVEC)' },
    { name: 'Chefferies traditionnelles', text: 'Chefferies traditionnelles et guides religieux' },
    { name: 'Réseau des ONG partenaires', text: 'Réseau des ONG partenaires (RONE)' },
    { name: 'Districts sanitaires et DRENA', text: 'Districts sanitaires et DRENA' },
  ]

  // Duplication pour défilement continu infini
  const dupLevel1 = [...level1Partners, ...level1Partners, ...level1Partners]
  const dupLevel2 = [...level2Partners, ...level2Partners, ...level2Partners]
  const dupLevel3 = [...level3Partners, ...level3Partners, ...level3Partners]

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
              className="px-6 py-3 bg-secondary hover:bg-secondaryHover text-textDark font-bold rounded transition-all shadow-xs inline-flex items-center gap-2 text-sm sm:text-base"
            >
              <Handshake size={17} />
              <span>Consulter les appels à partenariat</span>
            </Link>
            <Link
              href="/contact?type=partenariat"
              className="px-6 py-3 bg-white text-primary border border-white hover:bg-secondary hover:text-textDark font-bold rounded transition-all shadow-xs inline-flex items-center gap-2 text-sm sm:text-base"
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

          {/* TITRE DE LA SECTION DÉFILEMENT PAR NIVEAU D'ENGAGEMENT (Style de la maquette) */}
          <div className="mb-14">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-textDark leading-tight">
              Nos partenaires,<br />
              <span className="text-[#96601b]">par niveau d’engagement.</span>
            </h2>
          </div>

          {/* LES 3 NIVEAUX D'ENGAGEMENT EN DÉFILEMENT CONTINU */}
          <div className="space-y-12">
            {/* NIVEAU 1 */}
            <div className="partner-level-row">
              <div className="partner-level-label">
                <span className="partner-level-bar bg-[#d97706]" />
                <div className="partner-level-content">
                  <span className="partner-level-tag text-[#d97706]">Niveau 1</span>
                  <h3 className="partner-level-title">Partenaires techniques et financiers</h3>
                  <p className="partner-level-desc">Ils financent et accompagnent techniquement nos programmes.</p>
                </div>
              </div>
              <div className="partner-marquee-mask">
                <div className="marquee-track-1">
                  {dupLevel1.map((item, idx) =>
                    item.url ? (
                      <a
                        key={`n1-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="partner-card-item partner-card-square partner-card-link"
                        title={`${item.name} — Visiter le site officiel`}
                        aria-label={`Visiter le site officiel de ${item.name}`}
                      >
                        {item.logo ? (
                          <img src={item.logo} alt={item.name} />
                        ) : (
                          <span className="partner-card-text">{item.text ?? item.name}</span>
                        )}
                        <span className="partner-card-ext" aria-hidden="true">
                          <ArrowUpRight size={14} />
                        </span>
                      </a>
                    ) : (
                      <div key={`n1-${idx}`} className="partner-card-item partner-card-square" title={item.name}>
                        {item.logo ? (
                          <img src={item.logo} alt={item.name} />
                        ) : (
                          <span className="partner-card-text">{item.text ?? item.name}</span>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* NIVEAU 2 */}
            <div className="partner-level-row">
              <div className="partner-level-label">
                <span className="partner-level-bar bg-[#e2b23a]" />
                <div className="partner-level-content">
                  <span className="partner-level-tag text-[#b37a22]">Niveau 2</span>
                  <h3 className="partner-level-title">Partenaires institutionnels</h3>
                  <p className="partner-level-desc">L’État et ses agences, avec lesquels nos projets sont conventionnés.</p>
                </div>
              </div>
              <div className="partner-marquee-mask">
                <div className="marquee-track-2">
                  {dupLevel2.map((item, idx) =>
                    item.url ? (
                      <a
                        key={`n2-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="partner-card-item partner-card-square partner-card-link"
                        title={`${item.name} — Visiter le site officiel`}
                        aria-label={`Visiter le site officiel de ${item.name}`}
                      >
                        {item.logo ? (
                          <img src={item.logo} alt={item.name} />
                        ) : (
                          <span className="partner-card-text">{item.text ?? item.name}</span>
                        )}
                        <span className="partner-card-ext" aria-hidden="true">
                          <ArrowUpRight size={14} />
                        </span>
                      </a>
                    ) : (
                      <div key={`n2-${idx}`} className="partner-card-item partner-card-square" title={item.name}>
                        {item.logo ? (
                          <img src={item.logo} alt={item.name} />
                        ) : (
                          <span className="partner-card-text">{item.text ?? item.name}</span>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* NIVEAU 3 */}
            <div className="partner-level-row">
              <div className="partner-level-label">
                <span className="partner-level-bar bg-[#06352a]" />
                <div className="partner-level-content">
                  <span className="partner-level-tag text-[#06352a]">Niveau 3</span>
                  <h3 className="partner-level-title">Partenaires opérationnels et communautaires</h3>
                  <p className="partner-level-desc">Les acteurs locaux qui conduisent les activités avec nous sur le terrain.</p>
                </div>
              </div>
              <div className="partner-marquee-mask">
                <div className="marquee-track-3">
                  {dupLevel3.map((item, idx) => (
                    <div key={`n3-${idx}`} className="partner-card-item" title={item.name}>
                      {item.logo ? (
                        <img src={item.logo} alt={item.name} />
                      ) : (
                        <span className="partner-card-text">{item.text ?? item.name}</span>
                      )}
                    </div>
                  ))}
                </div>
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
              className="px-7 py-3.5 bg-secondary hover:bg-secondaryHover text-textDark font-bold rounded transition-all shadow-xs inline-flex items-center justify-center gap-2"
            >
              <span>Voir les projets à financer</span>
              <ArrowRight size={17} />
            </Link>
            <Link
              href="/contact?type=partenariat"
              className="px-7 py-3.5 bg-white text-primary hover:bg-secondary hover:text-textDark font-bold rounded transition-all shadow-xs inline-flex items-center justify-center"
            >
              <span>Contacter la Direction des Partenariats</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
