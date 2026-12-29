'use client'

import { useEffect, useState, useCallback } from 'react'
import { Download, Eye, Mail, RefreshCw, Search, Trash2, X, CheckCircle2, Paperclip } from 'lucide-react'
import { apiGet, apiPost, type SubmissionRow } from './api'

const TYPE_LABELS: Record<string, string> = {
  contact: 'Message général',
  partenariat: 'Partenariat',
  information: 'Information',
  candidature: 'Candidature / Bénévolat',
  'document-request': 'Demande PDF',
  newsletter: 'Newsletter',
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  nouveau: { label: 'Nouveau', cls: 'bg-amber-100 text-amber-900 border-amber-300' },
  en_cours: { label: 'En cours', cls: 'bg-sky-100 text-sky-900 border-sky-300' },
  traite: { label: 'Traité', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  archive: { label: 'Archivé', cls: 'bg-stone-200 text-stone-700 border-stone-300' },
}

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

export function SubmissionsTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<SubmissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<SubmissionRow | null>(null)
  const [editStatus, setEditStatus] = useState<SubmissionRow['status']>('nouveau')
  const [editNotes, setEditNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams({ resource: 'submissions', type: typeFilter, status: statusFilter })
      const data = await apiGet<{ ok: boolean; items: SubmissionRow[] }>(`/api/admin.php?${qs.toString()}`)
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur de chargement', 'err')
    } finally {
      setLoading(false)
    }
  }, [typeFilter, statusFilter, notify])

  useEffect(() => {
    load()
  }, [load])

  const openDetail = (row: SubmissionRow) => {
    setSelected(row)
    setEditStatus(row.status)
    setEditNotes(row.notes_admin || '')
  }

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await apiPost(
        '/api/admin.php',
        { resource: 'submissions', action: 'save', id: selected.id, status: editStatus, notes_admin: editNotes },
        csrfToken
      )
      notify('Demande mise à jour.')
      setSelected(null)
      await load()
      onChanged()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur lors de la sauvegarde', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement cette demande de la boîte de réception ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'submissions', action: 'delete', id }, csrfToken)
      notify('Demande supprimée.')
      if (selected?.id === id) setSelected(null)
      await load()
      onChanged()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur lors de la suppression', 'err')
    }
  }

  const filtered = items.filter((r) => {
    if (!query.trim()) return true
    const q = query.toLowerCase()
    return (
      r.reference.toLowerCase().includes(q) ||
      (r.nom || '').toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      (r.organisation || '').toLowerCase().includes(q) ||
      (r.sujet || '').toLowerCase().includes(q) ||
      (r.message || '').toLowerCase().includes(q)
    )
  })

  const csvUrl = `/api/admin.php?${new URLSearchParams({
    resource: 'submissions',
    type: typeFilter,
    status: statusFilter,
    export: 'csv',
  }).toString()}`

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#d9e0dc] shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#5b6862] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher nom, email, réf..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#d9e0dc] bg-[#f5f2ea]/50 focus:bg-white focus:border-[#06352a] outline-none"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filtrer par catégorie"
            className="px-3 py-2 text-sm rounded-xl border border-[#d9e0dc] bg-white text-[#1c2a24]"
          >
            <option value="all">Toutes les catégories</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrer par statut"
            className="px-3 py-2 text-sm rounded-xl border border-[#d9e0dc] bg-white text-[#1c2a24]"
          >
            <option value="all">Tous les statuts</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border border-[#d9e0dc] bg-white hover:bg-[#f5f2ea] text-[#06352a]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
          <a
            href={csvUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl bg-[#06352a] text-white hover:bg-[#04231b]"
          >
            <Download className="w-4 h-4" />
            Exporter CSV
          </a>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#d9e0dc] shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement de la boîte de réception...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Mail className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucune demande trouvée</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Toutes les demandes envoyées depuis le site (Contact, Partenariats, Médiathèque, Newsletter) apparaîtront ici automatiquement.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f5f2ea] text-[#06352a] text-xs uppercase tracking-wider border-b border-[#d9e0dc]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Réf. / Date</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Expéditeur</th>
                  <th className="px-4 py-3 font-semibold">Objet / Message</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9e0dc]/70">
                {filtered.map((row) => {
                  const st = STATUS_META[row.status] || STATUS_META.nouveau
                  return (
                    <tr key={row.id} className="hover:bg-[#f5f2ea]/50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#06352a]">{row.reference}</div>
                        <div className="text-xs text-[#5b6862]">{row.created_at}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#e4ede6] text-[#06352a]">
                          {TYPE_LABELS[row.action_type] || row.action_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0b1813]">{row.nom || 'Abonné newsletter'}</div>
                        <div className="text-xs text-[#5b6862]">{row.email}</div>
                        {row.organisation && <div className="text-xs text-[#12775a] font-medium">{row.organisation}</div>}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {row.sujet && <div className="font-medium text-[#0b1813] truncate">{row.sujet}</div>}
                        <div className="text-xs text-[#5b6862] line-clamp-2">{row.message || '—'}</div>
                        {row.attachment_name && (
                          <div className="inline-flex items-center gap-1 mt-1 text-xs text-[#06352a] font-medium">
                            <Paperclip className="w-3 h-3" /> {row.attachment_name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetail(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#06352a]/10 text-[#06352a] hover:bg-[#06352a] hover:text-white transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" /> Traiter
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            title="Supprimer"
                            className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#d9e0dc] shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-[#06352a] text-white rounded-t-2xl">
              <div>
                <div className="text-xs uppercase tracking-wider text-[#e2b23a] font-semibold">
                  {TYPE_LABELS[selected.action_type] || selected.action_type} · {selected.reference}
                </div>
                <h3 className="text-lg font-bold mt-0.5 text-white">{selected.nom || selected.email}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f5f2ea] p-4 rounded-xl">
                <div>
                  <span className="text-xs text-[#5b6862] block">Email</span>
                  <a href={`mailto:${selected.email}`} className="font-semibold text-[#06352a] underline">
                    {selected.email}
                  </a>
                </div>
                <div>
                  <span className="text-xs text-[#5b6862] block">Téléphone</span>
                  <span className="font-medium">{selected.telephone || 'Non renseigné'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#5b6862] block">Organisation</span>
                  <span className="font-medium">{selected.organisation || 'Non renseignée'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#5b6862] block">Reçu le</span>
                  <span className="font-medium">{selected.created_at}</span>
                </div>
                {selected.attachment_name && (
                  <div className="sm:col-span-2">
                    <span className="text-xs text-[#5b6862] block">Pièce jointe envoyée par e-mail</span>
                    <span className="font-medium text-[#06352a]">{selected.attachment_name}</span>
                  </div>
                )}
              </div>

              {selected.sujet && (
                <div>
                  <div className="text-xs font-semibold uppercase text-[#5b6862] mb-1">Objet / Document concerné</div>
                  <div className="font-semibold text-[#0b1813]">{selected.sujet}</div>
                </div>
              )}

              {selected.message && (
                <div>
                  <div className="text-xs font-semibold uppercase text-[#5b6862] mb-1">Message</div>
                  <div className="p-4 rounded-xl border border-[#d9e0dc] bg-white whitespace-pre-wrap text-[#1c2a24]">
                    {selected.message}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#d9e0dc] grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#06352a] mb-1.5">
                    Statut de traitement
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as SubmissionRow['status'])}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white font-medium"
                  >
                    <option value="nouveau">Nouveau (non lu)</option>
                    <option value="en_cours">En cours de traitement</option>
                    <option value="traite">Traité / Répondu</option>
                    <option value="archive">Archivé</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[#06352a] mb-1.5">
                    Notes internes de suivi (équipe EICF)
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Ex. : Appelé le 15/01, transmis à la Direction des Programmes..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white resize-y"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl border border-[#d9e0dc] text-sm font-medium hover:bg-[#f5f2ea]"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b] disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? 'Enregistrement...' : 'Enregistrer le suivi'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
