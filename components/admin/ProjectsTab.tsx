'use client'

import { useEffect, useState, useCallback } from 'react'
import { FolderKanban, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { domains } from '@/lib/data'
import { apiGet, apiPost, apiUpload, type ProjectRow } from './api'

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const STATUS_LABELS: Record<ProjectRow['status'], { label: string; cls: string }> = {
  'en-cours': { label: 'En cours', cls: 'bg-emerald-100 text-emerald-900' },
  acheve: { label: 'Achevé', cls: 'bg-sky-100 text-sky-900' },
  conception: { label: 'En conception', cls: 'bg-amber-100 text-amber-900' },
}

const EMPTY_FORM = {
  id: 0,
  name: '',
  full_name: '',
  status: 'en-cours' as ProjectRow['status'],
  domain_slug: domains[0]?.slug || 'developpement-social-communautaire',
  zone: '',
  periode: '2026 - 2027',
  budget: '',
  beneficiaires: 0,
  beneficiaires_label: 'bénéficiaires directs',
  summary: '',
  resultatsText: '',
  partnersText: '',
  besoin_financement: '',
  image: '/images/hero.jpg',
  is_published: true,
}

export function ProjectsTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<ProjectRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; items: ProjectRow[] }>('/api/admin.php?resource=projects')
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement projets', 'err')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  const openEdit = (p: ProjectRow) => {
    setForm({
      id: p.id,
      name: p.name,
      full_name: p.full_name,
      status: p.status,
      domain_slug: p.domain_slug || domains[0]?.slug || 'developpement-social-communautaire',
      zone: p.zone,
      periode: p.periode || '',
      budget: p.budget || '',
      beneficiaires: Number(p.beneficiaires || 0),
      beneficiaires_label: p.beneficiaires_label || 'bénéficiaires directs',
      summary: p.summary,
      resultatsText: (p.resultats || []).join('\n'),
      partnersText: (p.partners || []).join(', '),
      besoin_financement: p.besoin_financement || '',
      image: p.image || '/images/hero.jpg',
      is_published: Boolean(p.is_published),
    })
    setShowForm(true)
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'image', csrfToken)
      setForm((prev) => ({ ...prev, image: res.url }))
      notify('Photo du projet téléversée.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur upload image', 'err')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const resultats = form.resultatsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
      const partners = form.partnersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      await apiPost(
        '/api/admin.php',
        {
          resource: 'projects',
          id: form.id,
          name: form.name,
          full_name: form.full_name || form.name,
          status: form.status,
          domain_slug: form.domain_slug,
          zone: form.zone,
          periode: form.periode,
          budget: form.budget,
          beneficiaires: Number(form.beneficiaires || 0),
          beneficiaires_label: form.beneficiaires_label,
          summary: form.summary,
          resultats,
          partners,
          besoin_financement: form.besoin_financement,
          image: form.image,
          is_published: form.is_published,
        },
        csrfToken
      )
      notify(form.id ? 'Projet mis à jour.' : 'Nouveau projet enregistré.')
      setShowForm(false)
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur enregistrement projet', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement ce projet ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'projects', action: 'delete', id }, csrfToken)
      notify('Projet supprimé.')
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur suppression', 'err')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#d9e0dc]">
        <div>
          <h2 className="text-lg font-bold text-[#06352a]">Portefeuille Projets</h2>
          <p className="text-xs text-[#5b6862]">
            Ajoutez de nouveaux projets (en cours, achevés ou en recherche de financement) visibles sur le site.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
        >
          <Plus className="w-4 h-4" /> Nouveau projet
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#06352a]/25 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#d9e0dc] pb-3">
            <h3 className="text-base font-bold text-[#06352a]">
              {form.id ? 'Modifier le projet' : 'Ajouter un nouveau projet'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-[#f5f2ea]">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Nom court / Acronyme *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex. : PASEA Phase 2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Statut *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProjectRow['status'] })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                <option value="en-cours">En cours</option>
                <option value="acheve">Achevé</option>
                <option value="conception">En conception (recherche financement)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Intitulé complet</label>
              <input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Intitulé officiel complet du programme"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Domaine d’intervention</label>
              <select
                value={form.domain_slug}
                onChange={(e) => setForm({ ...form, domain_slug: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                {domains.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.num} — {d.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Zone d’intervention *</label>
              <input
                required
                value={form.zone}
                onChange={(e) => setForm({ ...form, zone: e.target.value })}
                placeholder="Ex. : Hambol (Katiola), Bounkani (Bouna)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Période</label>
              <input
                value={form.periode}
                onChange={(e) => setForm({ ...form, periode: e.target.value })}
                placeholder="Ex. : 2026 - 2028"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Budget / Financement recherché</label>
              <input
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="Ex. : 320 millions FCFA"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Nombre de bénéficiaires</label>
              <input
                type="number"
                min={0}
                value={form.beneficiaires}
                onChange={(e) => setForm({ ...form, beneficiaires: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Libellé bénéficiaires</label>
              <input
                value={form.beneficiaires_label}
                onChange={(e) => setForm({ ...form, beneficiaires_label: e.target.value })}
                placeholder="Ex. : jeunes formés et insérés"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Partenaires (séparés par virgule)</label>
              <input
                value={form.partnersText}
                onChange={(e) => setForm({ ...form, partnersText: e.target.value })}
                placeholder="Ex. : Banque mondiale, UNICEF, MINHAS"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Photo terrain</label>
              <div className="flex items-center gap-2">
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#f8eed3] text-[#06352a] font-semibold text-xs cursor-pointer hover:bg-[#e2b23a] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Envoi...' : 'Importer'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Résumé du projet *</label>
              <textarea
                required
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Objectif, approche communautaire et impact attendu..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">
                Résultats clés (un résultat par ligne)
              </label>
              <textarea
                rows={3}
                value={form.resultatsText}
                onChange={(e) => setForm({ ...form, resultatsText: e.target.value })}
                placeholder={"Ex. :\n788 latrines familiales construites\n10 villages certifiés FDAL"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d9e0dc]">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#06352a] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                className="w-4 h-4 accent-[#06352a]"
              />
              Afficher sur le site public
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-[#d9e0dc] text-sm font-medium hover:bg-[#f5f2ea]"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b] disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-[#d9e0dc] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement des projets...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <FolderKanban className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucun projet ajouté via le back-office</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Les projets historiques d’EICF (PASEA, SWEDD, PEJEDEC…) sont déjà en ligne. Cliquez sur « Nouveau projet » pour en ajouter d’autres.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9e0dc]">
            {items.map((p) => {
              const st = STATUS_LABELS[p.status] || STATUS_LABELS['en-cours']
              return (
                <div key={p.id} className="p-4 flex flex-wrap items-center gap-4 hover:bg-[#f5f2ea]/40">
                  <img
                    src={p.image || '/images/hero.jpg'}
                    alt={p.name}
                    className="w-20 h-14 rounded-xl object-cover border border-[#d9e0dc] shrink-0"
                  />
                  <div className="flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${st.cls}`}>{st.label}</span>
                      <span className="text-[#5b6862]">{p.zone}</span>
                      {p.beneficiaires > 0 && (
                        <span className="font-semibold text-[#06352a]">
                          · {p.beneficiaires.toLocaleString('fr-FR')} {p.beneficiaires_label}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-[#0b1813] mt-1">{p.name}</div>
                    <div className="text-xs text-[#5b6862] line-clamp-1">{p.summary}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#06352a]/10 text-[#06352a] hover:bg-[#06352a] hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
