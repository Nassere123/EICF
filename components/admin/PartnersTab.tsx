'use client'

import { useEffect, useState, useCallback } from 'react'
import { ExternalLink, Handshake, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { apiGet, apiPost, apiUpload, type PartnerRow } from './api'

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const LEVEL_META: Record<1 | 2 | 3, { label: string; cls: string }> = {
  1: { label: 'Niveau 1 · Technique & Financier', cls: 'bg-amber-100 text-amber-900' },
  2: { label: 'Niveau 2 · Institutionnel', cls: 'bg-emerald-100 text-emerald-900' },
  3: { label: 'Niveau 3 · Opérationnel & Communautaire', cls: 'bg-sky-100 text-sky-900' },
}

const EMPTY_FORM = {
  id: 0,
  name: '',
  level: 1 as 1 | 2 | 3,
  logo: '',
  text_label: '',
  url: '',
  show_on_home: true,
  sort_order: 10,
  is_published: true,
}

export function PartnersTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<PartnerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; items: PartnerRow[] }>('/api/admin.php?resource=partners')
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement partenaires', 'err')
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

  const openEdit = (p: PartnerRow) => {
    setForm({
      id: p.id,
      name: p.name,
      level: p.level,
      logo: p.logo || '',
      text_label: p.text_label || '',
      url: p.url || '',
      show_on_home: Boolean(p.show_on_home),
      sort_order: Number(p.sort_order ?? 10),
      is_published: Boolean(p.is_published),
    })
    setShowForm(true)
  }

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'image', csrfToken)
      setForm((prev) => ({ ...prev, logo: res.url }))
      notify('Logo partenaire téléversé.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur téléversement logo', 'err')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiPost('/api/admin.php', { resource: 'partners', ...form }, csrfToken)
      notify(form.id ? 'Partenaire mis à jour.' : 'Nouveau partenaire ajouté.')
      setShowForm(false)
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur enregistrement partenaire', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce partenaire du back-office ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'partners', action: 'delete', id }, csrfToken)
      notify('Partenaire supprimé.')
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
          <h2 className="text-lg font-bold text-[#06352a]">Partenaires &amp; Bailleurs (Logos + Liens)</h2>
          <p className="text-xs text-[#5b6862]">
            Ajoutez de nouveaux partenaires (avec logo PNG et lien officiel) : ils apparaissent dans les carrousels de /partenaires et sur l’accueil.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
        >
          <Plus className="w-4 h-4" /> Nouveau partenaire
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#06352a]/25 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#d9e0dc] pb-3">
            <h3 className="text-base font-bold text-[#06352a]">
              {form.id ? 'Modifier le partenaire' : 'Ajouter un nouveau partenaire'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-[#f5f2ea]">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Nom de l’institution *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex. : Banque Africaine de Développement (BAD)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Niveau d’engagement *</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: Number(e.target.value) as 1 | 2 | 3 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                <option value={1}>Niveau 1 — Partenaires techniques et financiers</option>
                <option value={2}>Niveau 2 — Partenaires institutionnels</option>
                <option value={3}>Niveau 3 — Partenaires opérationnels et communautaires</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Site web officiel (lien au clic)</label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://www.afdb.org"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Ordre d’affichage (plus petit = en premier)</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Logo (PNG fond transparent recommandé)</label>
              <div className="flex flex-wrap items-center gap-3">
                {form.logo && (
                  <div className="w-16 h-16 rounded-xl border border-[#d9e0dc] bg-white p-2 flex items-center justify-center shrink-0">
                    <img src={form.logo} alt={form.name || 'Logo'} className="max-w-full max-h-full object-contain" />
                  </div>
                )}
                <input
                  value={form.logo}
                  onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  placeholder="/uploads/logo-partenaire.png (optionnel pour niveau 3)"
                  className="flex-1 min-w-[200px] px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#e2b23a] text-[#06352a] font-bold text-xs cursor-pointer hover:bg-[#c89a22] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Envoi...' : 'Importer un logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            {form.level === 3 && (
              <div className="md:col-span-2">
                <label className="block font-semibold text-[#06352a] mb-1">Libellé court dans la carte (si pas de logo)</label>
                <input
                  value={form.text_label}
                  onChange={(e) => setForm({ ...form, text_label: e.target.value })}
                  placeholder="Ex. : Coopératives agricoles du Hambol"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d9e0dc]">
            <div className="flex flex-wrap items-center gap-5 text-sm">
              <label className="inline-flex items-center gap-2 font-medium text-[#06352a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.show_on_home}
                  onChange={(e) => setForm({ ...form, show_on_home: e.target.checked })}
                  className="w-4 h-4 accent-[#06352a]"
                />
                Afficher aussi dans « Ils nous font confiance » (Accueil)
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#06352a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  className="w-4 h-4 accent-[#06352a]"
                />
                Publié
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
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement des partenaires...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Handshake className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucun partenaire ajouté via le back-office</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Les 17 partenaires actuels (USAID, Banque mondiale, UNICEF, Primature, Ministères…) restent affichés. Ajoutez ici tout nouveau partenaire.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9e0dc]">
            {items.map((p) => {
              const lv = LEVEL_META[p.level] || LEVEL_META[1]
              return (
                <div key={p.id} className="p-4 flex flex-wrap items-center gap-4 hover:bg-[#f5f2ea]/40">
                  <div className="w-16 h-16 rounded-xl border border-[#d9e0dc] bg-white p-2 flex items-center justify-center shrink-0">
                    {p.logo ? (
                      <img src={p.logo} alt={p.name} className="max-w-full max-h-full object-contain" />
                    ) : (
                      <Handshake className="w-6 h-6 text-[#06352a]/50" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${lv.cls}`}>{lv.label}</span>
                      {Boolean(p.show_on_home) && p.logo && (
                        <span className="px-2 py-0.5 rounded-full bg-[#f8eed3] text-[#06352a] font-semibold">
                          Accueil
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-[#0b1813] mt-1">{p.name}</div>
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#12775a] hover:underline"
                      >
                        {p.url} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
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
