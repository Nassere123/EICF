'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Modal } from '@/components/Modal'
import {
  Calendar,
  ArrowRight,
  MapPin,
  Search,
  Sparkles,
  BookOpen,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'
import {
  news as staticNews,
  newsCategories,
  formatDate,
  projects as staticProjects,
  getPartner,
} from '@/lib/data'
import { useLiveContent, mergeArticles, mergeProjects, type MergedNewsItem } from '@/lib/useLiveContent'

export default function ActualitesIndexPage() {
  const { articles: liveArticles, projects: liveProjects } = useLiveContent()
  const news = useMemo(() => mergeArticles(staticNews, liveArticles), [liveArticles])
  const projects = useMemo(() => mergeProjects(staticProjects, liveProjects), [liveProjects])

  const [selectedCat, setSelectedCat] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [readerArticle, setReaderArticle] = useState<MergedNewsItem | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const slugParam = params.get('article')
    const catParam = params.get('cat')
    const qParam = params.get('q')
    if (catParam) setSelectedCat(catParam)
    if (qParam) setSearchQuery(qParam)
    if (slugParam) {
      const match = news.find((n) => n.slug === slugParam)
      if (match) setReaderArticle(match)
    }
  }, [news])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams()
    if (selectedCat !== 'all') params.set('cat', selectedCat)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
  }, [selectedCat, searchQuery])
  const [nlEmail, setNlEmail] = useState<string>('')
  const [nlStatus, setNlStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [nlError, setNlError] = useState<string>('')

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nlEmail || nlStatus === 'loading') return
    setNlStatus('loading')
    setNlError('')
    try {
      const res = await fetch('/api/submit.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'newsletter', email: nlEmail, source: 'actualites' }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'Inscription impossible pour le moment.')
      }
      setNlStatus('success')
      setNlEmail('')
    } catch (err) {
      setNlStatus('error')
      setNlError(err instanceof Error ? err.message : 'Erreur réseau, veuillez réessayer.')
    }
  }

  // Filtrage combiné catégorie + recherche
  const filtered = news.filter((n) => {
    const matchesCat = selectedCat === 'all' || n.category === selectedCat
    const matchesSearch =
      searchQuery === '' ||
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.location && n.location.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCat && matchesSearch
  })

  const featured = filtered[0]
  const rest = filtered.slice(1)

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Accueil</Link>
            <span>/</span>
            <span>Actualités &amp; Événements</span>
          </div>

          <span className="inline-block text-secondary font-bold tracking-wider uppercase text-xs sm:text-sm mb-3">
            Récits de Terrain &amp; Vie Institutionnelle
          </span>

          <h1 className="display">
            Actualités, missions &amp;{' '}
            <em className="block sm:inline">activités au plus près des communautés.</em>
          </h1>

          <p className="lead max-w-3xl">
            Suivez les temps forts de l’ONG EICF : cérémonies officielles, missions de
            supervision de bailleurs, ateliers de formation, communiqués institutionnels et
            histoires concrètes de terrain.
          </p>
        </div>
      </section>

      {/* SECTION ACTUALITÉS */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* BARRE DE RECHERCHE ET FILTRE UNIFIÉ */}
          <div className="mb-12 bg-white rounded-2xl p-6 sm:p-8 border border-black/8 shadow-sm">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div>
                <span className="inline-flex items-center gap-2 text-secondaryText font-bold tracking-wider uppercase text-xs">
                  <span className="w-2 h-2 rounded-full bg-secondaryText" />
                  Rubriques éditoriales
                </span>
                <h2 className="text-2xl sm:text-3xl font-heading font-bold text-textDark mt-1">
                  Toutes les parutions EICF
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    aria-label="Rechercher une actualité"
                    placeholder="Rechercher une actualité, une localité..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[44px] pl-11 pr-4 py-2.5 rounded-lg border border-black/12 bg-background text-sm text-textDark focus:outline-none focus:ring-2 focus:ring-secondary/40 focus:border-secondary focus:bg-white transition-all"
                  />
                </div>

                <label className="sr-only" htmlFor="news-cat-select">Catégorie</label>
                <select
                  id="news-cat-select"
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg border border-black/12 bg-white text-sm font-semibold text-textDark"
                >
                  <option value="all">Toutes les publications ({news.length})</option>
                  {newsCategories.map((cat) => {
                    const count = news.filter((n) => n.category === cat).length
                    return (
                      <option key={cat} value={cat}>
                        {cat} ({count})
                      </option>
                    )
                  })}
                </select>
              </div>
            </div>
            {(selectedCat !== 'all' || searchQuery) && (
              <div className="mt-4 pt-4 border-t border-black/5 flex items-center justify-between text-xs text-muted">
                <span aria-live="polite">
                  {filtered.length} publication{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => { setSelectedCat('all'); setSearchQuery('') }}
                  className="font-bold text-primary hover:underline"
                >
                  Effacer les filtres
                </button>
              </div>
            )}
          </div>

          {/* RÉSULTAT VIDE */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-border max-w-xl mx-auto my-12">
              <BookOpen size={36} className="mx-auto text-muted mb-3" />
              <p className="text-base font-bold text-textDark">
                Aucun article ne correspond à votre recherche.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCat('all')
                  setSearchQuery('')
                }}
                className="mt-4 px-6 py-2.5 rounded bg-secondary hover:bg-secondaryHover text-textDark text-xs font-bold transition-all shadow-xs"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <>
              {/* ARTICLE MIS EN AVANT (Style Charity Organization) */}
              {featured && (
                <div className="relative rounded-3xl overflow-hidden shadow-2xl group mb-12 min-h-[420px] sm:min-h-[480px] flex items-end">
                  <img
                    src={featured.image}
                    alt={featured.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
                  <div className="relative z-10 p-6 sm:p-10 md:p-12 max-w-3xl text-white">
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <span className="bg-secondary text-textDark px-4 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
                        À la une · {featured.category}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-white/80 inline-flex items-center gap-1.5">
                        <Calendar size={14} />
                        {formatDate(featured.date)}
                      </span>
                      {featured.location && (
                        <span className="text-xs text-white/80 inline-flex items-center gap-1">
                          <MapPin size={13} className="text-secondary" />
                          <span>{featured.location}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-white mb-4 leading-snug">
                      {featured.title}
                    </h3>
                    <p className="text-white/85 text-sm sm:text-base md:text-lg mb-6 line-clamp-2 leading-relaxed">
                      {featured.excerpt}
                    </p>
                    {featured.isDynamic ? (
                      <button
                        type="button"
                        onClick={() => setReaderArticle(featured)}
                        className="inline-flex items-center gap-2 text-secondary font-bold hover:underline text-sm sm:text-base"
                      >
                        <span>Lire l’article complet</span>
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <Link
                        href={`/actualites/${featured.slug}`}
                        className="inline-flex items-center gap-2 text-secondary font-bold hover:underline text-sm sm:text-base"
                      >
                        <span>Lire l’article complet</span>
                        <ArrowRight size={16} />
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* AUTRES ARTICLES EN GRILLE */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {rest.map((n) => {
                  const p = n.project ? projects.find((x) => x.slug === n.project) : null

                  return (
                    <article
                      key={n.slug}
                      className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all group border border-black/5 flex flex-col"
                    >
                      <div className="relative h-56 overflow-hidden">
                        <img
                          src={n.image}
                          alt={n.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-primary shadow-sm">
                          {n.category}
                        </div>

                        {p && (
                          <div className="absolute bottom-3 left-3 bg-primary/90 text-white backdrop-blur px-2.5 py-0.5 rounded-full text-xs font-bold">
                            Projet {p.name}
                          </div>
                        )}
                      </div>

                      <div className="p-6 flex flex-col flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted mb-3">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} />
                            <span>{formatDate(n.date)}</span>
                          </span>

                          {n.location && (
                            <span className="inline-flex items-center gap-1 text-xs text-textDark/70">
                              <MapPin size={12} className="text-secondary" />
                              <span className="truncate max-w-[140px]">{n.location}</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-heading font-bold text-textDark mb-3 group-hover:text-primary transition-colors leading-snug">
                          {n.isDynamic ? (
                            <button type="button" onClick={() => setReaderArticle(n)} className="text-left">
                              {n.title}
                            </button>
                          ) : (
                            <Link href={`/actualites/${n.slug}`}>{n.title}</Link>
                          )}
                        </h3>

                        <p className="text-muted text-sm mb-5 line-clamp-3 flex-1 leading-relaxed">
                          {n.excerpt}
                        </p>

                        <div className="pt-4 border-t border-border/60">
                          {n.isDynamic ? (
                            <button
                              type="button"
                              onClick={() => setReaderArticle(n)}
                              className="text-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all"
                            >
                              <span>Lire l’article complet</span>
                              <ArrowRight size={14} />
                            </button>
                          ) : (
                            <Link
                              href={`/actualites/${n.slug}`}
                              className="text-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all"
                            >
                              <span>Lire l’article complet</span>
                              <ArrowRight size={14} />
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* BANDEAU NEWSLETTER INSTITUTIONNELLE */}
      <section className="py-16 bg-white border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-background rounded-3xl p-8 sm:p-12 border border-border flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <span className="text-secondaryText font-bold text-xs uppercase tracking-wider block mb-1.5">
                Veille &amp; Communication Institutionnelle
              </span>
              <h3 className="text-2xl font-heading font-bold text-textDark mb-2">
                Recevez notre bulletin d’information trimestriel
              </h3>
              <p className="text-muted text-xs sm:text-sm leading-relaxed">
                Résultats de missions, clôtures de projets et publications de notes de capitalisation directement dans votre boîte de réception.
              </p>
            </div>

            {nlStatus === 'success' ? (
              <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-lg bg-background border border-black/10 text-primary text-xs sm:text-sm font-semibold">
                <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
                <span>Inscription confirmée au bulletin d’information EICF !</span>
              </div>
            ) : (
              <div className="w-full md:w-auto">
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto"
                >
                  <input
                    type="email"
                    required
                    value={nlEmail}
                    onChange={(e) => setNlEmail(e.target.value)}
                    placeholder="Votre adresse email professionnelle"
                    className="px-4 py-3 rounded border border-border bg-white text-xs sm:text-sm text-textDark focus:outline-none focus:ring-2 focus:ring-primary/20 min-w-[280px]"
                  />
                  <button
                    type="submit"
                    disabled={nlStatus === 'loading'}
                    className="px-6 py-3 rounded bg-primary hover:bg-primaryDark disabled:bg-primary/60 text-white font-bold text-xs sm:text-sm transition-colors shrink-0 shadow-xs"
                  >
                    {nlStatus === 'loading' ? 'Envoi...' : 'S’abonner'}
                  </button>
                </form>
                {nlStatus === 'error' && (
                  <p role="alert" className="text-xs text-rose-700 mt-2 flex items-center gap-1.5">
                    <AlertCircle size={13} />
                    <span>{nlError}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      {/* MODALE LECTEUR POUR ARTICLES PUBLIÉS VIA LE BACK-OFFICE */}
      <Modal
        open={Boolean(readerArticle)}
        onClose={() => setReaderArticle(null)}
        ariaLabel={readerArticle?.title || 'Article'}
        panelClassName="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-border"
      >
        {readerArticle && (
          <article>
            <div className="relative h-64 sm:h-72 overflow-hidden">
              <img
                src={readerArticle.image}
                alt={readerArticle.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setReaderArticle(null)}
                aria-label="Fermer l’article"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
              >
                <X size={20} />
              </button>
              <div className="absolute bottom-4 left-6 bg-secondary text-textDark px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
                {readerArticle.category}
              </div>
            </div>
            <div className="p-6 sm:p-10 space-y-5">
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Calendar size={14} className="text-primary" />
                  {formatDate(readerArticle.date)}
                </span>
                {readerArticle.location && (
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <MapPin size={14} className="text-secondary" />
                    {readerArticle.location}
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-heading font-bold text-textDark leading-snug">
                {readerArticle.title}
              </h2>
              <p className="text-base font-semibold text-primary/90 leading-relaxed bg-background p-4 rounded-lg border border-black/10">
                {readerArticle.excerpt}
              </p>
              <div className="space-y-4 text-sm sm:text-base text-text leading-relaxed">
                {readerArticle.body.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              <div className="pt-4 border-t border-border flex justify-end">
                <button
                  type="button"
                  onClick={() => setReaderArticle(null)}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primaryDark"
                >
                  Fermer l’article
                </button>
              </div>
            </div>
          </article>
        )}
      </Modal>
    </>
  )
}
