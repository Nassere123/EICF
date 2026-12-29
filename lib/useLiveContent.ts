'use client'

import { useEffect, useState } from 'react'
import type { DocumentItem, DocCategory, DocType, NewsCategory, NewsItem, Project, Story } from './data'

export type LiveEventGreeting = {
  enabled: boolean
  title: string
  imageUrl: string
  durationMs: number
  confetti: boolean
  expiresAt: string
}

export type LiveArticle = {
  id: number
  slug: string
  title: string
  category: string
  date: string
  location?: string | null
  image?: string | null
  excerpt: string
  content?: string | null
  project?: string | null
}

export type LiveProject = {
  id: number
  slug: string
  name: string
  fullName: string
  status: 'en-cours' | 'acheve' | 'conception'
  domain: string
  zone: string
  periode?: string | null
  budget?: string | null
  beneficiaires: number
  beneficiairesLabel?: string | null
  summary: string
  resultats?: string[]
  partners?: string[]
  besoinFinancement?: string | null
  image?: string | null
}

export type LiveDocument = {
  id: number
  code: string
  slug: string
  title: string
  type: string
  category: string
  confidentiality: 'public' | 'sur-demande'
  year: number
  size?: string | null
  pages?: string | null
  summary: string
  fileUrl?: string | null
  project?: string | null
}

export type LiveTestimonial = {
  id: number
  slug: string
  name: string
  role: string
  locality: string
  domain: string
  year: string
  project: string
  image: string
  quote: string
  story: string
  beforeAfterImpact: {
    indicator: string
    before: string
    after: string
  }
  consentProtected: boolean
}

export type LivePartner = {
  id: number
  slug: string
  name: string
  level: 1 | 2 | 3
  logo?: string | null
  text?: string | null
  url?: string | null
  showOnHome: boolean
  sortOrder: number
}

export type LiveContentPayload = {
  ok: boolean
  articles: LiveArticle[]
  projects: LiveProject[]
  documents: LiveDocument[]
  testimonials?: LiveTestimonial[]
  partners?: LivePartner[]
  settings: {
    event_greeting?: LiveEventGreeting
  }
}

export type MergedNewsItem = NewsItem & { isDynamic?: boolean }
export type MergedProject = Project & { isDynamic?: boolean }

let cachedPromise: Promise<LiveContentPayload | null> | null = null

export function fetchLiveContent(force = false): Promise<LiveContentPayload | null> {
  if (!force && cachedPromise) return cachedPromise
  cachedPromise = fetch('/api/content.php', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-cache',
  })
    .then(async (res) => {
      if (!res.ok) return null
      const json = (await res.json().catch(() => null)) as LiveContentPayload | null
      return json && json.ok ? json : null
    })
    .catch(() => null)
  return cachedPromise
}

export function useLiveContent() {
  const [data, setData] = useState<LiveContentPayload | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    fetchLiveContent().then((res) => {
      if (!active) return
      setData(res)
      setLoaded(true)
    })
    return () => {
      active = false
    }
  }, [])

  return {
    loaded,
    articles: data?.articles ?? [],
    projects: data?.projects ?? [],
    documents: data?.documents ?? [],
    testimonials: data?.testimonials ?? [],
    partners: data?.partners ?? [],
    eventGreeting: data?.settings?.event_greeting ?? null,
  }
}

export function mergeArticles(staticList: NewsItem[], liveList: LiveArticle[]): MergedNewsItem[] {
  if (!liveList.length) return staticList
  const staticSlugs = new Set(staticList.map((s) => s.slug))
  return liveList.map((item) => {
    const paragraphs = (item.content || item.excerpt || '')
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    return {
      slug: item.slug,
      title: item.title,
      date: item.date,
      category: (item.category || 'Actualités EICF') as NewsCategory,
      image: item.image || '/images/assemblee-villageoise.jpg',
      excerpt: item.excerpt,
      location: item.location || undefined,
      project: item.project || undefined,
      author: 'Direction Communication ONG EICF',
      body: paragraphs.length ? paragraphs : [item.excerpt],
      isDynamic: !staticSlugs.has(item.slug),
    }
  })
}

export function mergeProjects(staticList: Project[], liveList: LiveProject[]): MergedProject[] {
  if (!liveList.length) return staticList
  const staticMap = new Map(staticList.map((p) => [p.slug, p]))
  return liveList.map((item) => {
    const existing = staticMap.get(item.slug)
    return {
      ...(existing ?? {
        slug: item.slug,
        name: item.name,
        fullName: item.fullName || item.name,
        status: item.status,
        domain: item.domain || 'developpement-social-communautaire',
        zone: item.zone,
        regions: [],
        periode: item.periode || 'En cours',
        duree: item.periode || 'En cours',
        beneficiaires: Number(item.beneficiaires || 0),
        beneficiairesLabel: item.beneficiairesLabel || 'bénéficiaires directs',
        image: item.image || '/images/hero.jpg',
        summary: item.summary,
        objectifs: [item.summary],
        activites: [],
        resultats: item.resultats ?? [],
        indicateurs: [],
        partners: item.partners ?? [],
      }),
      slug: item.slug,
      name: item.name,
      fullName: item.fullName || item.name,
      status: item.status,
      domain: item.domain || existing?.domain || 'developpement-social-communautaire',
      zone: item.zone,
      periode: item.periode || existing?.periode || 'En cours',
      budget: item.budget || existing?.budget,
      beneficiaires: Number(item.beneficiaires || 0),
      beneficiairesLabel: item.beneficiairesLabel || existing?.beneficiairesLabel || 'bénéficiaires directs',
      image: item.image || existing?.image || '/images/hero.jpg',
      summary: item.summary,
      resultats: item.resultats && item.resultats.length ? item.resultats : existing?.resultats ?? [],
      partners: item.partners && item.partners.length ? item.partners : existing?.partners ?? [],
      besoinFinancement: item.besoinFinancement || existing?.besoinFinancement,
      isDynamic: !existing,
    }
  })
}

const VALID_DOC_CATS = new Set<string>(['gouvernance', 'politiques', 'procedures', 'rapports', 'capitalisation'])

function normalizeDocCategory(cat: string): DocCategory {
  if (VALID_DOC_CATS.has(cat)) return cat as DocCategory
  if (cat === 'institutionnel') return 'gouvernance'
  if (cat === 'projets' || cat === 'etudes') return 'capitalisation'
  if (cat === 'outils') return 'procedures'
  return 'rapports'
}

export function mergeDocuments(staticList: DocumentItem[], liveList: LiveDocument[]): DocumentItem[] {
  if (!liveList.length) return staticList
  return liveList.map((item) => ({
    slug: item.slug,
    code: item.code,
    title: item.title,
    type: (item.type || 'Rapports annuels') as DocType,
    category: normalizeDocCategory(item.category),
    confidentiality: item.confidentiality === 'sur-demande' ? 'sur-demande' : 'public',
    year: Number(item.year || new Date().getFullYear()),
    size: item.size || 'PDF',
    pages: item.pages || 'Document PDF',
    summary: item.summary,
    fileUrl: item.fileUrl || undefined,
    project: item.project || undefined,
  }))
}

export function mergeTestimonials(staticList: Story[], liveList: LiveTestimonial[]): Story[] {
  if (!liveList.length) return staticList
  return liveList.map((t) => ({
    slug: t.slug,
    name: t.name,
    role: t.role,
    locality: t.locality,
    domain: t.domain,
    year: t.year || String(new Date().getFullYear()),
    project: t.project || '',
    image: t.image || '/images/communaute-groupe-notables.jpg',
    quote: t.quote,
    story: t.story,
    beforeAfterImpact: {
      indicator: t.beforeAfterImpact?.indicator || 'Impact communautaire constaté',
      before: t.beforeAfterImpact?.before || 'Situation initiale',
      after: t.beforeAfterImpact?.after || 'Changement durable constaté',
    },
    consentProtected: Boolean(t.consentProtected),
  }))
}
