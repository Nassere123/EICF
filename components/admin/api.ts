'use client'

export type AdminUser = {
  id: number
  email: string
  name: string
  role: 'admin' | 'editeur'
}

export type AuthMeResponse = {
  ok: boolean
  authenticated: boolean
  needsSetup: boolean
  csrfToken: string
  user: AdminUser | null
  error?: string
}

export type DashboardStats = {
  submissionsNew: number
  submissionsTotal: number
  newsletterCount: number
  articlesTotal: number
  projectsTotal: number
  documentsTotal: number
  testimonialsTotal: number
  partnersTotal: number
}

export type SubmissionRow = {
  id: number
  reference: string
  action_type: 'contact' | 'partenariat' | 'information' | 'candidature' | 'document-request' | 'newsletter'
  status: 'nouveau' | 'en_cours' | 'traite' | 'archive'
  nom: string | null
  email: string
  telephone: string | null
  organisation: string | null
  sujet: string | null
  message: string | null
  meta?: Record<string, unknown> | null
  attachment_name: string | null
  notes_admin: string | null
  ip_address: string | null
  created_at: string
}

export type ArticleRow = {
  id: number
  slug: string
  title: string
  category: string
  published_date: string
  location: string | null
  image: string | null
  excerpt: string
  content: string
  project_slug: string | null
  is_published: number | boolean
  created_at?: string
}

export type ProjectRow = {
  id: number
  slug: string
  name: string
  full_name: string
  status: 'en-cours' | 'acheve' | 'conception'
  domain_slug: string
  zone: string
  periode: string | null
  budget: string | null
  beneficiaires: number
  beneficiaires_label: string
  summary: string
  resultats: string[]
  partners: string[]
  besoin_financement: string | null
  image: string | null
  is_published: number | boolean
}

export type DocumentRow = {
  id: number
  code: string
  slug: string
  title: string
  type: string
  category: string
  confidentiality: 'public' | 'sur-demande'
  year: number
  size_label: string | null
  pages_label: string | null
  summary: string
  file_url: string | null
  project_slug: string | null
  is_published: number | boolean
}

export type EventGreetingSettings = {
  enabled: boolean
  title: string
  imageUrl: string
  durationMs: number
  confetti: boolean
  expiresAt: string
}

export type TestimonialRow = {
  id: number
  slug: string
  name: string
  role: string
  locality: string
  domain: string
  year_label: string
  project_slug: string | null
  image: string | null
  quote: string
  story: string
  impact_indicator: string | null
  impact_before: string | null
  impact_after: string | null
  consent_protected: number | boolean
  is_published: number | boolean
}

export type PartnerRow = {
  id: number
  slug: string
  name: string
  level: 1 | 2 | 3
  logo: string | null
  text_label: string | null
  url: string | null
  show_on_home: number | boolean
  sort_order: number
  is_published: number | boolean
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  })
  const data = await res.json().catch(() => ({ ok: false, error: 'Réponse serveur invalide.' }))
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`)
  }
  return data as T
}

export async function apiPost<T>(url: string, body: Record<string, unknown>, csrfToken?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken
  }
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({ ok: false, error: 'Réponse serveur invalide.' }))
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`)
  }
  return data as T
}

export async function apiUpload(
  file: File,
  kind: 'image' | 'pdf',
  csrfToken: string
): Promise<{ ok: boolean; url: string; filename: string; sizeLabel: string }> {
  const form = new FormData()
  form.append('resource', 'upload')
  form.append('kind', kind)
  form.append('file', file)

  const res = await fetch('/api/admin.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json',
    },
    body: form,
  })
  const data = await res.json().catch(() => ({ ok: false, error: 'Échec du téléversement.' }))
  if (!res.ok) {
    throw new Error(data.error || `Erreur téléversement (${res.status})`)
  }
  return data
}
