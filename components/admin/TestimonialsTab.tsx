'use client'

import { useEffect, useState, useCallback } from 'react'
import { MessageSquareQuote, Pencil, Plus, Save, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { projects } from '@/lib/data'
import { apiGet, apiPost, apiUpload, type TestimonialRow } from './api'

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const DOMAIN_SUGGESTIONS = [
  'Eau & Assainissement',
  'Genre & Droits des Filles',
  'Emploi & Insertion Professionnelle',
  'Inclusion Financière & Autonomie Féminine',
  'Éducation & Protection de l’Enfance',
  'Paix & Cohésion Sociale',
  'Santé & Nutrition',
  'Action Humanitaire',
]

const EMPTY_FORM = {
  id: 0,
  name: '',
  role: '',
  locality: '',
  domain: DOMAIN_SUGGESTIONS[0],
  year_label: String(new Date().getFullYear()),
  project_slug: '',
  image: '/images/communaute-groupe-notables.jpg',
  quote: '',
  story: '',
  impact_indicator: '',
  impact_before: '',
  impact_after: '',
  consent_protected: false,
  is_published: true,
}

export function TestimonialsTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<TestimonialRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; items: TestimonialRow[] }>('/api/admin.php?resource=testimonials')
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement témoignages', 'err')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, year_label: String(new Date().getFullYear()) })
    setShowForm(true)
  }

  const openEdit = (t: TestimonialRow) => {
    setForm({
      id: t.id,
      name: t.name,
      role: t.role,
      locality: t.locality,
      domain: t.domain,
      year_label: t.year_label || String(new Date().getFullYear()),
      project_slug: t.project_slug || '',
      image: t.image || '/images/communaute-groupe-notables.jpg',
      quote: t.quote,
      story: t.story,
      impact_indicator: t.impact_indicator || '',
      impact_before: t.impact_before || '',
      impact_after: t.impact_after || '',
      consent_protected: Boolean(t.consent_protected),
      is_published: Boolean(t.is_published),
    })
    setShowForm(true)
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'image', csrfToken)
      setForm((prev) => ({ ...prev, image: res.url }))
      notify('Photo du témoignage importée.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur téléversement image', 'err')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiPost('/api/admin.php', { resource: 'testimonials', ...form }, csrfToken)
      notify(form.id ? 'Témoignage mis à jour.' : 'Nouveau témoignage enregistré.')
      setShowForm(false)
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur enregistrement témoignage', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement ce témoignage ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'testimonials', action: 'delete', id }, csrfToken)
      notify('Témoignage supprimé.')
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
          <h2 className="text-lg font-bold text-[#06352a]">Témoignages &amp; Récits de Bénéficiaires</h2>
          <p className="text-xs text-[#5b6862]">
            Publiez de nouveaux récits terrain avec impact Avant / Après et protection PSEA sur la page Témoignages.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
        >
          <Plus className="w-4 h-4" /> Nouveau témoignage
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#06352a]/25 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#d9e0dc] pb-3">
            <h3 className="text-base font-bold text-[#06352a]">
              {form.id ? 'Modifier le témoignage' : 'Ajouter un témoignage bénéficiaire'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-[#f5f2ea]">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Nom / Prénom (ou anonymisé) *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex. : Aminata K. ou Kouamé Norbert"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Rôle / Statut du bénéficiaire *</label>
              <input
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Ex. : Présidente de caisse AVEC / Jeune artisan"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Localité / Région *</label>
              <input
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="Ex. : Katiola (Région du Hambol)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Domaine thématique *</label>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                {DOMAIN_SUGGESTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Projet associé (optionnel)</label>
              <select
                value={form.project_slug}
                onChange={(e) => setForm({ ...form, project_slug: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                <option value="">— Aucun projet spécifique —</option>
                {projects.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name} — {p.zone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Année / Période</label>
              <input
                value={form.year_label}
                onChange={(e) => setForm({ ...form, year_label: e.target.value })}
                placeholder="Ex. : 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Photo terrain</label>
              <div className="flex items-center gap-2">
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#f8eed3] text-[#06352a] font-semibold text-xs cursor-pointer hover:bg-[#e2b23a] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Envoi...' : 'Importer photo'}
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
              <label className="block font-semibold text-[#06352a] mb-1">Citation mise en avant *</label>
              <textarea
                required
                rows={2}
                value={form.quote}
                onChange={(e) => setForm({ ...form, quote: e.target.value })}
                placeholder="Phrase marquante du bénéficiaire (sans guillemets)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Récit détaillé *</label>
              <textarea
                required
                rows={4}
                value={form.story}
                onChange={(e) => setForm({ ...form, story: e.target.value })}
                placeholder="Contexte, accompagnement EICF et transformation concrète..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2 p-4 rounded-xl bg-[#f5f2ea] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#06352a]">
                Impact mesuré « Avant / Après »
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  value={form.impact_indicator}
                  onChange={(e) => setForm({ ...form, impact_indicator: e.target.value })}
                  placeholder="Indicateur (ex. Revenu mensuel)"
                  className="px-3 py-2 rounded-lg border border-[#d9e0dc] bg-white text-xs"
                />
                <input
                  value={form.impact_before}
                  onChange={(e) => setForm({ ...form, impact_before: e.target.value })}
                  placeholder="Situation initiale (Avant)"
                  className="px-3 py-2 rounded-lg border border-[#d9e0dc] bg-white text-xs"
                />
                <input
                  value={form.impact_after}
                  onChange={(e) => setForm({ ...form, impact_after: e.target.value })}
                  placeholder="Changement constaté (Après)"
                  className="px-3 py-2 rounded-lg border border-[#d9e0dc] bg-white text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d9e0dc]">
            <div className="flex flex-wrap items-center gap-5 text-sm">
              <label className="inline-flex items-center gap-2 font-medium text-[#06352a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consent_protected}
                  onChange={(e) => setForm({ ...form, consent_protected: e.target.checked })}
                  className="w-4 h-4 accent-[#06352a]"
                />
                Identité protégée · PSEA (mineur/vulnérable)
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#06352a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  className="w-4 h-4 accent-[#06352a]"
                />
                Publier sur /temoignages
              </label>
            </div>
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
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement des témoignages...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquareQuote className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucun témoignage ajouté via le back-office</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Les 6 récits initiaux d’EICF sont déjà en ligne. Cliquez sur « Nouveau témoignage » pour en publier d’autres.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9e0dc]">
            {items.map((t) => (
              <div key={t.id} className="p-4 flex flex-wrap items-center gap-4 hover:bg-[#f5f2ea]/40">
                <img
                  src={t.image || '/images/communaute-groupe-notables.jpg'}
                  alt={t.name}
                  className="w-16 h-16 rounded-xl object-cover border border-[#d9e0dc] shrink-0"
                />
                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-[#e4ede6] text-[#06352a] font-medium">
                      {t.domain}
                    </span>
                    <span className="text-[#5b6862]">{t.locality} · {t.year_label}</span>
                    {Boolean(t.consent_protected) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-semibold">
                        <ShieldCheck className="w-3 h-3" /> PSEA
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-[#0b1813] mt-1">
                    {t.name} <span className="font-normal text-xs text-[#5b6862]">— {t.role}</span>
                  </div>
                  <div className="text-xs italic text-[#5b6862] line-clamp-1">« {t.quote} »</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#06352a]/10 text-[#06352a] hover:bg-[#06352a] hover:text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
