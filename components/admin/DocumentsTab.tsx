'use client'

import { useEffect, useState, useCallback } from 'react'
import { ExternalLink, FileText, Lock, Pencil, Plus, Save, Trash2, Upload, X, Globe } from 'lucide-react'
import { documentCategories, docTypes } from '@/lib/data'
import { apiGet, apiPost, apiUpload, type DocumentRow } from './api'

type Props = {
  csrfToken: string
  onChanged: () => void
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const CATEGORIES = documentCategories.filter((c) => c.id !== 'all')

const EMPTY_FORM = {
  id: 0,
  code: `EICF-DOC-${new Date().getFullYear()}-01`,
  title: '',
  type: String(docTypes[4] || 'Rapports annuels'),
  category: 'rapports',
  confidentiality: 'public' as 'public' | 'sur-demande',
  year: new Date().getFullYear(),
  size_label: 'PDF',
  pages_label: '',
  summary: '',
  file_url: '',
  is_published: true,
}

export function DocumentsTab({ csrfToken, onChanged, notify }: Props) {
  const [items, setItems] = useState<DocumentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; items: DocumentRow[] }>('/api/admin.php?resource=documents')
      setItems(data.items || [])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement médiathèque', 'err')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    const seq = String(items.length + 1).padStart(2, '0')
    setForm({ ...EMPTY_FORM, code: `EICF-DOC-${new Date().getFullYear()}-${seq}` })
    setShowForm(true)
  }

  const openEdit = (d: DocumentRow) => {
    setForm({
      id: d.id,
      code: d.code,
      title: d.title,
      type: d.type,
      category: d.category,
      confidentiality: d.confidentiality,
      year: Number(d.year || new Date().getFullYear()),
      size_label: d.size_label || 'PDF',
      pages_label: d.pages_label || '',
      summary: d.summary,
      file_url: d.file_url || '',
      is_published: Boolean(d.is_published),
    })
    setShowForm(true)
  }

  const handlePdfUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'pdf', csrfToken)
      setForm((prev) => ({
        ...prev,
        file_url: res.url,
        size_label: res.sizeLabel || prev.size_label,
      }))
      notify('Fichier PDF téléversé avec succès.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur téléversement PDF', 'err')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiPost('/api/admin.php', { resource: 'documents', ...form }, csrfToken)
      notify(form.id ? 'Document mis à jour.' : 'Document PDF ajouté à la médiathèque.')
      setShowForm(false)
      await load()
      onChanged()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur enregistrement document', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement ce document de la médiathèque ?')) return
    try {
      await apiPost('/api/admin.php', { resource: 'documents', action: 'delete', id }, csrfToken)
      notify('Document supprimé.')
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
          <h2 className="text-lg font-bold text-[#06352a]">Médiathèque & Centre Documentaire (PDF)</h2>
          <p className="text-xs text-[#5b6862]">
            Téléversez les vrais fichiers PDF (rapports annuels, statuts, audits, guides) en accès libre ou sur demande.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b]"
        >
          <Plus className="w-4 h-4" /> Ajouter un PDF
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#06352a]/25 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#d9e0dc] pb-3">
            <h3 className="text-base font-bold text-[#06352a]">
              {form.id ? 'Modifier le document' : 'Publier un document PDF'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-[#f5f2ea]">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-[#f5f2ea] p-4 rounded-xl border border-dashed border-[#06352a]/35 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-semibold text-[#06352a]">Fichier PDF (max 15 Mo)</div>
              <div className="text-xs text-[#5b6862]">
                {form.file_url ? (
                  <a href={form.file_url} target="_blank" rel="noreferrer" className="text-[#12775a] underline font-medium">
                    Fichier lié : {form.file_url}
                  </a>
                ) : (
                  'Aucun fichier PDF encore téléversé.'
                )}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#e2b23a] text-[#06352a] font-bold text-xs cursor-pointer hover:bg-[#c89a22]">
              <Upload className="w-4 h-4" />
              {uploading ? 'Téléversement en cours...' : 'Choisir un PDF'}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                disabled={uploading}
                onChange={(e) => handlePdfUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Titre du document *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex. : Rapport Annuel d’Activités ONG EICF 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Code référence *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Ex. : EICF-RA-2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Accès / Confidentialité</label>
              <select
                value={form.confidentiality}
                onChange={(e) => setForm({ ...form, confidentiality: e.target.value as 'public' | 'sur-demande' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                <option value="public">Public (téléchargement direct)</option>
                <option value="sur-demande">Sur demande (formulaire bailleur)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Catégorie documentaire</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Type de document</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
              >
                {docTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#06352a] mb-1">Année</label>
                <input
                  type="number"
                  min={2008}
                  max={2100}
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#06352a] mb-1">Pages</label>
                <input
                  value={form.pages_label}
                  onChange={(e) => setForm({ ...form, pages_label: e.target.value })}
                  placeholder="Ex. : 42 pages"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-[#06352a] mb-1">Description / Sommaire *</label>
              <textarea
                required
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Présentation synthétique du contenu du document..."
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
              Visible dans la médiathèque publique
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
          <div className="p-10 text-center text-sm text-[#5b6862]">Chargement des documents...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-10 h-10 text-[#5b6862]/40 mx-auto mb-3" />
            <p className="font-semibold text-[#0b1813]">Aucun document PDF téléversé</p>
            <p className="text-sm text-[#5b6862] mt-1">
              Cliquez sur « Ajouter un PDF » pour mettre en ligne vos rapports annuels, statuts ou audits.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9e0dc]">
            {items.map((d) => (
              <div key={d.id} className="p-4 flex flex-wrap items-center gap-4 hover:bg-[#f5f2ea]/40">
                <div className="w-12 h-12 rounded-xl bg-[#e4ede6] text-[#06352a] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#06352a]">{d.code}</span>
                    <span className="text-[#5b6862]">· {d.year}</span>
                    {d.size_label && <span className="text-[#5b6862]">· {d.size_label}</span>}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                        d.confidentiality === 'public'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {d.confidentiality === 'public' ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {d.confidentiality === 'public' ? 'Public' : 'Sur demande'}
                    </span>
                  </div>
                  <div className="font-bold text-[#0b1813] mt-0.5">{d.title}</div>
                  <div className="text-xs text-[#5b6862] line-clamp-1">{d.summary}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  {d.file_url && (
                    <a
                      href={d.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#d9e0dc] text-[#06352a] hover:bg-[#f5f2ea]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> PDF
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(d)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#06352a]/10 text-[#06352a] hover:bg-[#06352a] hover:text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(d.id)}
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
