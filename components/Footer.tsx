'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  ArrowRight,
  Check,
} from 'lucide-react'
import { org, domains } from '@/lib/data'

export function Footer() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [nlError, setNlError] = useState<string | null>(null)

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || submitting) return
    setSubmitting(true)
    setNlError(null)
    try {
      const res = await fetch('/api/submit.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'newsletter', email, source: 'footer' }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'Inscription impossible pour le moment.')
      }
      setSubscribed(true)
      setEmail('')
      setTimeout(() => setSubscribed(false), 5000)
    } catch (err) {
      setNlError(err instanceof Error ? err.message : 'Erreur réseau, veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Colonne 1 : Marque & Mission */}
          <div className="footer-brand">
            <Link href="/" className="brand">
              <img src={org.logo} alt="Logo EICF" />
              <span className="brand-text">
                <strong>{org.name}</strong>
                <small>Depuis 2008 · Côte d’Ivoire</small>
              </span>
            </Link>
            <p>
              <strong>{org.fullName} (EICF)</strong> est une organisation non
              gouvernementale ivoirienne dédiée au développement communautaire,
              à l’autonomisation et à la paix.
            </p>

            <div className="socials">
              <a
                href={`https://wa.me/${org.whatsapp}?text=Bonjour%20EICF`}
                target="_blank"
                rel="noopener noreferrer"
                title="WhatsApp officiel EICF"
                aria-label="WhatsApp officiel EICF"
              >
                <MessageCircle size={18} />
              </a>
              <a
                href={`mailto:${org.email}`}
                title={`Écrire à ${org.email}`}
                aria-label={`Envoyer un email à ${org.email}`}
              >
                <Mail size={18} />
              </a>
              <a
                href={`tel:${org.phone}`}
                title={`Appeler ${org.phone}`}
                aria-label={`Appeler le ${org.phone}`}
              >
                <Phone size={18} />
              </a>
            </div>
          </div>

          {/* Colonne 2 : Navigation institutionnelle */}
          <div>
            <h4 className="footer-title">Navigation</h4>
            <div className="footer-links">
              <Link href="/">Accueil</Link>
              <Link href="/a-propos">À propos d’EICF</Link>
              <Link href="/capacites-institutionnelles">Capacités institutionnelles</Link>
              <Link href="/a-propos#gouvernance">Gouvernance & organigramme</Link>
              <Link href="/cartographie">Cartographie des interventions</Link>
              <Link href="/impact">EICF Impact — nos résultats</Link>
              <Link href="/partenaires">Nos partenaires</Link>
              <Link href="/appels-a-partenariat">Appels à partenariat</Link>
              <Link href="/contact">Contact & nous rejoindre</Link>
            </div>
          </div>

          {/* Colonne 3 : Domaines clés */}
          <div>
            <h4 className="footer-title">Domaines clés</h4>
            <div className="footer-links">
              {domains.slice(0, 6).map((dom) => (
                <Link
                  key={dom.slug}
                  href={`/domaines-intervention/${dom.slug}`}
                >
                  {dom.title}
                </Link>
              ))}
              <Link
                href="/domaines-intervention"
                style={{ color: 'var(--green)', fontWeight: 700 }}
              >
                Voir les 11 domaines &rarr;
              </Link>
            </div>
          </div>

          {/* Colonne 4 : Coordonnées & Newsletter */}
          <div>
            <h4 className="footer-title">Nous contacter</h4>
            <div className="footer-contact">
              <div>
                <MapPin size={16} />
                <span>{org.address}</span>
              </div>
              <div>
                <Phone size={16} />
                <a href={`tel:${org.phone}`}>{org.phone}</a>
              </div>
              <div>
                <Mail size={16} />
                <a href={`mailto:${org.email}`}>{org.email}</a>
              </div>
            </div>

            <h4 className="footer-title" style={{ marginTop: '26px' }}>
              Lettre d’information
            </h4>
            <p style={{ fontSize: '12.5px', color: 'var(--muted)' }}>
              Recevez trimestriellement nos résultats et actualités de terrain.
            </p>

            {subscribed ? (
              <div
                style={{
                  marginTop: '14px',
                  padding: '10px 14px',
                  borderRadius: '999px',
                  background: 'var(--green-3)',
                  color: '#fff',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Check size={16} />
                <span>Merci pour votre inscription certifiée !</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="newsletter">
                <div style={{ display: 'none' }} aria-hidden="true">
                  <input type="text" name="_gotcha_nl" tabIndex={-1} autoComplete="off" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre.email@organisation.org"
                  required
                />
                <button type="submit" disabled={submitting} aria-label="S’inscrire à la newsletter">
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
            {nlError && (
              <p role="alert" style={{ fontSize: '12px', color: '#b91c1c', marginTop: '8px' }}>
                {nlError}
              </p>
            )}
          </div>
        </div>

        {/* Bas de page */}
        <div className="footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} {org.fullName} (ONG EICF). Tous droits
            réservés.
          </p>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <Link href="/capacites-institutionnelles">Transparence &amp; Redevabilité</Link>
            <Link href="/mediatheque">Rapports &amp; Audits</Link>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/politique-de-confidentialite">Politique de confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
