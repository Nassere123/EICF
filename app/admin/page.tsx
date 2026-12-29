'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Handshake,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  MessageSquareQuote,
  Newspaper,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from 'lucide-react'
import {
  apiGet,
  apiPost,
  type AdminUser,
  type AuthMeResponse,
  type DashboardStats,
} from '@/components/admin/api'
import { SubmissionsTab } from '@/components/admin/SubmissionsTab'
import { ArticlesTab } from '@/components/admin/ArticlesTab'
import { ProjectsTab } from '@/components/admin/ProjectsTab'
import { DocumentsTab } from '@/components/admin/DocumentsTab'
import { EventGreetingTab } from '@/components/admin/EventGreetingTab'
import { TestimonialsTab } from '@/components/admin/TestimonialsTab'
import { PartnersTab } from '@/components/admin/PartnersTab'

type TabId = 'submissions' | 'articles' | 'projects' | 'testimonials' | 'partners' | 'documents' | 'greeting'

export default function AdminPage() {
  const [bootLoading, setBootLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [user, setUser] = useState<AdminUser | null>(null)
  const [csrfToken, setCsrfToken] = useState('')
  const [activeTab, setActiveTab] = useState<TabId>('submissions')
  const [stats, setStats] = useState<DashboardStats | null>(null)

  // Auth form states
  const [authName, setAuthName] = useState('Direction ONG EICF')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  // Toast
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null)

  const notify = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone })
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev))
    }, 4500)
  }, [])

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiGet<{ ok: boolean; stats: DashboardStats }>('/api/admin.php?resource=dashboard')
      setStats(res.stats)
    } catch {
      // Silencieux si la session expire
    }
  }, [])

  const checkAuth = useCallback(async () => {
    setBootLoading(true)
    setBootError(null)
    try {
      const me = await apiGet<AuthMeResponse>('/api/auth.php?action=me')
      setCsrfToken(me.csrfToken || '')
      setNeedsSetup(Boolean(me.needsSetup))
      if (me.authenticated && me.user) {
        setUser(me.user)
        await loadDashboard()
      } else {
        setUser(null)
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'API Back-Office inaccessible.')
    } finally {
      setBootLoading(false)
    }
  }, [loadDashboard])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthSubmitting(true)
    setAuthError(null)
    try {
      const payload = needsSetup
        ? { action: 'setup', name: authName, email: authEmail, password: authPassword }
        : { action: 'login', email: authEmail, password: authPassword }

      const res = await apiPost<{ ok: boolean; user: AdminUser; csrfToken: string }>('/api/auth.php', payload)
      setUser(res.user)
      setCsrfToken(res.csrfToken)
      setNeedsSetup(false)
      setAuthPassword('')
      await loadDashboard()
      notify(needsSetup ? 'Compte administrateur créé avec succès.' : `Bienvenue, ${res.user.name}.`)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Échec de connexion.')
    } finally {
      setAuthSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await apiPost('/api/auth.php', { action: 'logout' }, csrfToken)
    } catch {
      // ignore
    }
    setUser(null)
    setStats(null)
    notify('Vous êtes déconnecté.')
  }

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#f5f2ea] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img src="/logo.png" alt="ONG EICF" className="w-16 h-16 mx-auto object-contain" />
          <p className="text-sm font-medium text-[#06352a]">Chargement du Back-Office ONG EICF...</p>
        </div>
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="min-h-screen bg-[#f5f2ea] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#d9e0dc] p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#06352a]">Service Back-Office indisponible</h1>
          <p className="text-sm text-[#5b6862]">{bootError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={checkAuth}
              className="px-4 py-2 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
            >
              Réessayer
            </button>
            <a
              href="/"
              className="px-4 py-2 rounded-xl border border-[#d9e0dc] text-sm font-medium text-[#06352a] hover:bg-[#f5f2ea]"
            >
              Retour au site
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Écran Connexion ou Première Configuration
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#04231b] via-[#06352a] to-[#0a4a3b] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
          <div className="bg-[#f5f2ea] px-8 py-6 text-center border-b border-[#d9e0dc]">
            <img src="/logo.png" alt="ONG EICF" className="w-16 h-16 mx-auto object-contain mb-3" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#06352a] text-[#e2b23a] text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Espace Administration
            </div>
            <h1 className="text-2xl font-bold text-[#06352a]">
              {needsSetup ? 'Première configuration' : 'Back-Office ONG EICF'}
            </h1>
            <p className="text-xs text-[#5b6862] mt-1">
              {needsSetup
                ? 'Créez le premier compte administrateur sécurisé pour gérer ongeicf.org.'
                : 'Connectez-vous pour gérer les demandes, actualités, projets et documents.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="p-8 space-y-4 text-sm">
            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                {authError}
              </div>
            )}

            {needsSetup && (
              <div>
                <label className="block font-semibold text-[#06352a] mb-1">Nom complet</label>
                <input
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white focus:border-[#06352a] outline-none"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Adresse e-mail administrateur</label>
              <input
                type="email"
                required
                autoComplete="username"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@ongeicf.org"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white focus:border-[#06352a] outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">
                Mot de passe {needsSetup && <span className="text-[#5b6862] font-normal">(8 caractères min.)</span>}
              </label>
              <input
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white focus:border-[#06352a] outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 rounded-xl bg-[#06352a] text-white font-semibold hover:bg-[#04231b] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
            >
              <KeyRound className="w-4 h-4 text-[#e2b23a]" />
              {authSubmitting
                ? 'Vérification...'
                : needsSetup
                  ? 'Créer le compte administrateur'
                  : 'Se connecter'}
            </button>

            <div className="text-center pt-2">
              <a href="/" className="text-xs text-[#5b6862] hover:text-[#06352a] underline">
                ← Retourner sur le site public ongeicf.org
              </a>
            </div>
          </form>
        </div>
      </div>
    )
  }

  const tabs: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'submissions', label: 'Boîte de réception', icon: Inbox, badge: stats?.submissionsNew || 0 },
    { id: 'articles', label: 'Actualités', icon: Newspaper },
    { id: 'projects', label: 'Projets', icon: FolderKanban },
    { id: 'testimonials', label: 'Témoignages', icon: MessageSquareQuote },
    { id: 'partners', label: 'Partenaires', icon: Handshake },
    { id: 'documents', label: 'Médiathèque PDF', icon: FileText },
    { id: 'greeting', label: 'Carte Événementielle', icon: Sparkles },
  ]

  return (
    <div className="min-h-screen bg-[#f5f2ea] text-[#1c2a24]">
      {/* Top Bar */}
      <header className="bg-[#06352a] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logo.png" alt="ONG EICF" className="w-10 h-10 rounded-lg bg-white p-1 object-contain shrink-0" />
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-widest text-[#e2b23a] font-bold">Back-Office</div>
              <div className="font-bold text-sm sm:text-base truncate leading-tight">ONG EICF — Administration</div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:block text-right text-xs leading-tight">
              <div className="font-semibold text-white">{user.name}</div>
              <div className="text-white/70">{user.email}</div>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Voir le site</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e2b23a] hover:bg-[#c89a22] text-xs font-bold text-[#06352a] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Nouvelles demandes', value: stats?.submissionsNew ?? 0, icon: Inbox, accent: true },
            { label: 'Total demandes', value: stats?.submissionsTotal ?? 0, icon: Mail },
            { label: 'Abonnés newsletter', value: stats?.newsletterCount ?? 0, icon: CheckCircle2 },
            { label: 'Actualités CMS', value: stats?.articlesTotal ?? 0, icon: Newspaper },
            { label: 'Projets CMS', value: stats?.projectsTotal ?? 0, icon: FolderKanban },
            { label: 'Documents PDF', value: stats?.documentsTotal ?? 0, icon: FileText },
          ].map((kpi) => {
            const Icon = kpi.icon
            return (
              <div
                key={kpi.label}
                className={`rounded-2xl p-4 border shadow-xs ${
                  kpi.accent
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-textDark border-border'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs font-semibold ${kpi.accent ? 'text-secondary' : 'text-muted'}`}>
                    {kpi.label}
                  </span>
                  <Icon className={`w-4 h-4 ${kpi.accent ? 'text-secondary' : 'text-primary/60'}`} />
                </div>
                <div className="text-2xl font-bold font-heading tabular-nums">{kpi.value}</div>
              </div>
            )
          })}
        </section>

        {/* Navigation Tabs (7 onglets) */}
        <nav aria-label="Modules du back-office" className="flex flex-wrap gap-2 border-b border-[#d9e0dc] pb-3">
          {tabs.map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#06352a] text-white shadow-sm'
                    : 'bg-white text-[#1c2a24] border border-[#d9e0dc] hover:bg-[#e4ede6]/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#e2b23a]' : 'text-[#06352a]'}`} />
                {t.label}
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      active ? 'bg-[#e2b23a] text-[#06352a]' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Contenu actif */}
        <main>
          {activeTab === 'submissions' && (
            <SubmissionsTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'articles' && (
            <ArticlesTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'projects' && (
            <ProjectsTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'testimonials' && (
            <TestimonialsTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'partners' && (
            <PartnersTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'documents' && (
            <DocumentsTab csrfToken={csrfToken} onChanged={loadDashboard} notify={notify} />
          )}
          {activeTab === 'greeting' && <EventGreetingTab csrfToken={csrfToken} notify={notify} />}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 border ${
            toast.tone === 'err'
              ? 'bg-red-700 text-white border-red-800'
              : 'bg-[#06352a] text-white border-[#e2b23a]/50'
          }`}
        >
          {toast.tone === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#e2b23a] shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  )
}
