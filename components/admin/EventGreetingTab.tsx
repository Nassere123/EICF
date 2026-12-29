'use client'

import { useEffect, useState, useCallback } from 'react'
import { Save, Sparkles, Upload } from 'lucide-react'
import { apiGet, apiPost, apiUpload, type EventGreetingSettings } from './api'

type Props = {
  csrfToken: string
  notify: (msg: string, tone?: 'ok' | 'err') => void
}

const DEFAULT_GREETING: EventGreetingSettings = {
  enabled: true,
  title: 'Meilleurs Vœux 2027 — ONG EICF',
  imageUrl: '/images/voeux-2027.jpg',
  durationMs: 5500,
  confetti: true,
  expiresAt: '2027-02-01',
}

export function EventGreetingTab({ csrfToken, notify }: Props) {
  const [form, setForm] = useState<EventGreetingSettings>(DEFAULT_GREETING)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ ok: boolean; settings: { event_greeting?: EventGreetingSettings } }>(
        '/api/admin.php?resource=settings'
      )
      if (data.settings?.event_greeting) {
        setForm({ ...DEFAULT_GREETING, ...data.settings.event_greeting })
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur chargement paramètres', 'err')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    load()
  }, [load])

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const res = await apiUpload(file, 'image', csrfToken)
      setForm((prev) => ({ ...prev, imageUrl: res.url }))
      notify('Nouveau visuel importé. Pensez à cliquer sur Enregistrer.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erreur téléversement visuel', 'err')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiPost(
        '/api/admin.php',
        { resource: 'settings', key: 'event_greeting', value: form },
        csrfToken
      )
      notify('Configuration de la carte événementielle enregistrée.')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur sauvegarde', 'err')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="bg-white rounded-2xl border border-[#d9e0dc] p-10 text-center text-sm text-[#5b6862]">Chargement...</div>
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-3 bg-white rounded-2xl border border-[#d9e0dc] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#d9e0dc] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#06352a] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#e2b23a]" />
              Carte événementielle d’accueil
            </h2>
            <p className="text-xs text-[#5b6862] mt-1">
              Activez, désactivez ou remplacez le visuel (Meilleurs Vœux, Journée de la Femme, Anniversaire EICF…) sans développeur.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
              form.enabled ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {form.enabled ? 'Active' : 'Désactivée'}
          </span>
        </div>

        <div className="space-y-4 text-sm">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#f5f2ea] cursor-pointer">
            <div>
              <div className="font-semibold text-[#06352a]">Afficher la carte à l’ouverture de la page d’accueil</div>
              <div className="text-xs text-[#5b6862]">Décochez pour masquer immédiatement la carte sur le site.</div>
            </div>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="w-5 h-5 accent-[#06352a]"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#f5f2ea] cursor-pointer">
            <div>
              <div className="font-semibold text-[#06352a]">Animation d’éclat festif (confettis)</div>
              <div className="text-xs text-[#5b6862]">Déclenche les canons à confettis or & vert à l’apparition.</div>
            </div>
            <input
              type="checkbox"
              checked={form.confetti}
              onChange={(e) => setForm({ ...form, confetti: e.target.checked })}
              className="w-5 h-5 accent-[#06352a]"
            />
          </label>

          <div>
            <label className="block font-semibold text-[#06352a] mb-1">Titre / texte alternatif</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#d9e0dc] bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#06352a] mb-1">Visuel affiché (JPG, PNG ou WebP)</label>
            <div className="flex items-center gap-2">
              <input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#d9e0dc] bg-white text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#e2b23a] text-[#06352a] font-bold text-xs cursor-pointer hover:bg-[#c89a22] shrink-0">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Envoi...' : 'Changer l’image'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#06352a] mb-1">
                Durée d’affichage : {(form.durationMs / 1000).toFixed(1)} secondes
              </label>
              <input
                type="range"
                min={2500}
                max={12000}
                step={500}
                value={form.durationMs}
                onChange={(e) => setForm({ ...form, durationMs: Number(e.target.value) })}
                className="w-full accent-[#06352a]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#06352a] mb-1">Date de fin automatique</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#d9e0dc] bg-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#06352a] text-white text-sm font-semibold hover:bg-[#04231b] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Enregistrement...' : 'Enregistrer la configuration'}
          </button>
        </div>
      </form>

      <div className="lg:col-span-2 bg-[#04231b] text-white rounded-2xl p-6 flex flex-col justify-between gap-4 border border-[#06352a]">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#e2b23a] font-semibold mb-1">Aperçu en direct</div>
          <p className="text-xs text-white/75">
            Tel que les visiteurs le verront à l’ouverture de <span className="font-semibold text-white">ongeicf.org</span>.
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden border-2 border-[#e2b23a]/60 shadow-2xl bg-black/20">
          <img
            src={form.imageUrl || '/images/voeux-2027.jpg'}
            alt={form.title}
            className="w-full h-auto object-cover block"
          />
        </div>

        <div className="text-xs text-white/80 flex items-center justify-between border-t border-white/15 pt-3">
          <span>Durée : {(form.durationMs / 1000).toFixed(1)} s</span>
          <span>Fin : {form.expiresAt || 'Aucune'}</span>
        </div>
      </div>
    </div>
  )
}
