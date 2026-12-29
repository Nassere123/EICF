'use client'

import { useEffect, useState, useCallback } from 'react'
import { Newspaper, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { newsCategories } from '@/lib/data'
import { apiGet, apiPost, apiUpload, type ArticleRow } from './api'

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const EMPTY_FORM = {
  id: 0,
  title: '',
  category: 'Actualités EICF',
  published_date: new Date().toISOString().slice(0, 10),
  location: 'Abidjan, Côte d’Ivoire',
  image: '/images/assemblee-villageoise.jpg',
  excerpt: '',
  content: '',
  project_slug: '',
  is_published: true,
}

export function ArticlesTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<ArticleRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; items: ArticleRow[] }>('/api/admin.php?resource=articles')
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement actualités', 'err')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, published_date: new Date().toISOString().slice(0, 10) })
    setShowForm(true)
  }

  const openEdit = (item: ArticleRow) => {
    setForm({
      id: item.id,
      title: item.title,
      category: item.category || 'Actualités EICF',
      published_date: item.published_date || new Date().toISOString().slice(0, 10),
      location: item.location || '',
      image: item.image || '/images/assemblee-villageoise.jpg',
      excerpt: item.excerpt || '',
      content: item.content || '',
      project_slug: item.project_slug || '',
      is_published: Boolean(item.is_published),
    })
    setShowForm(true)
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'image', csrfToken)
      setForm((prev) => ({ ...prev, image: res.url }))
      notify('Image téléversée avec succès.')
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
      await apiPost('/api/admin.php', { resource: 'articles', ...form }, csrfToken)
      notify(form.id ? 'Article mis à jour.' : 'Nouvel article publié dans le back-office.')
      setShowForm(false)
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur enregistrement article', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement cet article ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'articles', action: 'delete', id }, csrfToken)
      notify('Article supprimé.')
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
          <h2 className="text-lg font-bold text-[#06352a]">Actualités & Événements</h2>
          <p className="text-xs text-[#5b6862]">
            Les articles publiés ici s’affichent en tête de la page Actualités et sur la page d’accueil.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
        >
          <Plus className="w-4 h-4" /> Nouvel article
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#06352a]/25 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#d9e0dc] pb-3">
            <h3 className="text-base font-bold text-[#06352a]">
              {form.id ? 'Modifier l’article' : 'Rédiger un nouvel article'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-[#f5f2ea]">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Titre de l’article *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex. : Remise de certificats FDAL à 10 villages du Hambol"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Catégorie</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                {newsCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Date de publication *</label>
              <input
                type="date"
                required
                value={form.published_date}
                onChange={(e) => setForm({ ...form, published_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Lieu</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Ex. : Katiola, Hambol"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Image d’illustration</label>
              <div className="flex items-center gap-2">
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/uploads/..."
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#f8eed3] text-[#06352a] font-semibold text-xs cursor-pointer hover:bg-[#e2b23a] transition-colors shrink-0">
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
              <label className="block font-semibold text-[#06352a] mb-1">Résumé court (chapô) *</label>
              <textarea
                required
                rows={2}
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                placeholder="Résumé affiché sur la carte d'actualité (2 à 3 phrases)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Contenu complet de l’article</label>
              <textarea
                rows={5}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Séparez vos paragraphes par une ligne vide..."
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
              Publier immédiatement sur le site public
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
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement des articles...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Newspaper className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucun article personnalisé pour le moment</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Les articles institutionnels d’origine restent visibles sur le site. Cliquez sur « Nouvel article » pour publier une nouvelle actualité.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9e0dc]">
            {items.map((item) => (
              <div key={item.id} className="p-4 flex flex-wrap items-center gap-4 hover:bg-[#f5f2ea]/40">
                <img
                  src={item.image || '/images/assemblee-villageoise.jpg'}
                  alt={item.title}
                  className="w-20 h-14 rounded-xl object-cover border border-[#d9e0dc] shrink-0 bg-[#f5f2ea]"
                />
                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-[#e4ede6] text-[#06352a] font-medium">
                      {item.category}
                    </span>
                    <span className="text-[#5b6862]">{item.published_date}</span>
                    {item.location && <span className="text-[#5b6862]">· {item.location}</span>}
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        item.is_published ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {item.is_published ? 'Publié' : 'Brouillon'}
                    </span>
                  </div>
                  <div className="font-bold text-[#0b1813] mt-1">{item.title}</div>
                  <div className="text-xs text-[#5b6862] line-clamp-1">{item.excerpt}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#06352a]/10 text-[#06352a] hover:bg-[#06352a] hover:text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                    title="Supprimer"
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
