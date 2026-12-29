'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { X } from 'lucide-react'
import { fetchLiveContent, type LiveEventGreeting } from '@/lib/useLiveContent'

interface ConfettiParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  aspect: number
  color: string
  rotation: number
  vRot: number
  tilt: number
  vTilt: number
  shape: 'rect' | 'ribbon' | 'circle' | 'star'
  alpha: number
  drag: number
  gravity: number
  life: number
  maxLife: number
}

const COLORS = [
  '#facc15', // Or vif
  '#eab308', // Or profond
  '#fde047', // Or lumineux
  '#06352a', // Vert foncé EICF
  '#16a34a', // Vert festif
  '#f59e0b', // Ambre
  '#ffffff', // Blanc étincelle
]

const DEFAULT_CONFIG: LiveEventGreeting = {
  enabled: true,
  title: 'Meilleurs Vœux 2027 — ONG EICF',
  imageUrl: '/images/voeux-2027.jpg',
  durationMs: 5500,
  confetti: true,
  expiresAt: '2027-02-01',
}
const EXIT_ANIMATION_MS = 450

export function NewYearGreeting() {
  const [config, setConfig] = useState<LiveEventGreeting>(DEFAULT_CONFIG)
  const [visible, setVisible] = useState(false)
  const [closing, setClosing] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const exitTimerRef = useRef<number | null>(null)

  const dismiss = useCallback(() => {
    setClosing((prev) => {
      if (prev) return prev
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
      exitTimerRef.current = window.setTimeout(() => {
        setVisible(false)
      }, EXIT_ANIMATION_MS)
      return true
    })
  }, [])

  // Charge la config temps réel depuis /api/content.php (affiché 1 fois par session)
  useEffect(() => {
    let cancelled = false

    const sessionKey = 'eicf_greeting_seen'
    try {
      if (window.sessionStorage.getItem(sessionKey) === '1') return
    } catch {
      // sessionStorage indisponible
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKeyDown)

    fetchLiveContent().then((payload) => {
      if (cancelled) return
      const live = payload?.settings?.event_greeting
      const activeCfg: LiveEventGreeting = live
        ? {
            enabled: Boolean(live.enabled),
            title: live.title || DEFAULT_CONFIG.title,
            imageUrl: live.imageUrl || DEFAULT_CONFIG.imageUrl,
            durationMs: Math.max(2000, Math.min(15000, Number(live.durationMs) || DEFAULT_CONFIG.durationMs)),
            confetti: live.confetti !== false,
            expiresAt: live.expiresAt || DEFAULT_CONFIG.expiresAt,
          }
        : DEFAULT_CONFIG

      if (!activeCfg.enabled) return
      if (activeCfg.expiresAt) {
        const expiry = new Date(`${activeCfg.expiresAt}T23:59:59Z`)
        if (!Number.isNaN(expiry.getTime()) && new Date() > expiry) return
      }

      try {
        window.sessionStorage.setItem(sessionKey, '1')
      } catch {
        // ignore
      }

      setConfig(activeCfg)
      setVisible(true)
      setClosing(false)

      closeTimerRef.current = window.setTimeout(() => {
        dismiss()
      }, activeCfg.durationMs)
    })

    return () => {
      cancelled = true
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [dismiss])

  // Animation canon à confettis / serpentins (Canvas 2D, 60fps)
  useEffect(() => {
    if (!visible || !config.confetti) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = window.innerWidth
    let height = window.innerHeight

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: ConfettiParticle[] = []
    const shapes: ConfettiParticle['shape'][] = ['rect', 'rect', 'ribbon', 'circle', 'star']

    const spawnBurst = (
      originX: number,
      originY: number,
      count: number,
      angleMinDeg: number,
      angleMaxDeg: number,
      speedMin: number,
      speedMax: number
    ) => {
      for (let i = 0; i < count; i++) {
        const angle =
          ((angleMinDeg + Math.random() * (angleMaxDeg - angleMinDeg)) * Math.PI) / 180
        const speed = speedMin + Math.random() * (speedMax - speedMin)
        const shape = shapes[Math.floor(Math.random() * shapes.length)]
        particles.push({
          x: originX + (Math.random() - 0.5) * 18,
          y: originY + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: shape === 'ribbon' ? 10 + Math.random() * 8 : 6 + Math.random() * 7,
          aspect: shape === 'ribbon' ? 0.28 : 0.45 + Math.random() * 0.45,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          shape,
          alpha: 1,
          drag: 0.985 - Math.random() * 0.008,
          gravity: 0.24 + Math.random() * 0.14,
          life: 0,
          maxLife: 130 + Math.random() * 90,
        })
      }
    }

    // Vague 1 (0ms) : double canon gauche + droite + éclat central
    const speedScale = Math.min(1.15, Math.max(0.75, width / 1100))
    spawnBurst(0, height * 0.78, 70, -78, -22, 13 * speedScale, 26 * speedScale)
    spawnBurst(width, height * 0.78, 70, -158, -102, 13 * speedScale, 26 * speedScale)
    spawnBurst(width * 0.5, height * 0.48, 55, 0, 360, 5 * speedScale, 15 * speedScale)

    // Vague 2 (550ms) : second éclat festif haut-gauche & haut-droite
    const wave2Timer = window.setTimeout(() => {
      spawnBurst(width * 0.12, height * 0.3, 40, -45, 35, 7 * speedScale, 17 * speedScale)
      spawnBurst(width * 0.88, height * 0.3, 40, 145, 225, 7 * speedScale, 17 * speedScale)
    }, 550)

    const drawStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath()
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2
        const a2 = a1 + Math.PI / 5
        c.lineTo(Math.cos(a1) * r, Math.sin(a1) * r)
        c.lineTo(Math.cos(a2) * (r * 0.45), Math.sin(a2) * (r * 0.45))
      }
      c.closePath()
      c.fill()
    }

    let rafId = 0
    const render = () => {
      ctx.clearRect(0, 0, width, height)

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life++
        p.vx *= p.drag
        p.vy = p.vy * p.drag + p.gravity
        p.x += p.vx + Math.sin(p.tilt) * 0.6
        p.y += p.vy
        p.rotation += p.vRot
        p.tilt += p.vTilt

        const progress = p.life / p.maxLife
        p.alpha = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1

        if (p.life >= p.maxLife || p.y > height + 40) {
          particles.splice(i, 1)
          continue
        }

        ctx.save()
        ctx.globalAlpha = p.alpha
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.scale(1, Math.cos(p.tilt) * 0.85 + 0.15)
        ctx.fillStyle = p.color

        if (p.shape === 'circle') {
          ctx.beginPath()
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2)
          ctx.fill()
        } else if (p.shape === 'star') {
          drawStar(ctx, p.size * 0.55)
        } else {
          const w = p.size
          const h = p.size * p.aspect
          ctx.fillRect(-w / 2, -h / 2, w, h)
        }
        ctx.restore()
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(render)
      }
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      window.clearTimeout(wave2Timer)
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [visible, config.confetti])

  if (!visible) return null

  return (
    <div
      className={`ny-overlay ${closing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={config.title}
      onClick={dismiss}
    >
      {/* Confettis & éclats au-dessus du fond */}
      {config.confetti && (
        <canvas ref={canvasRef} className="ny-confetti-canvas" aria-hidden="true" />
      )}

      {/* Carte événementielle centrée */}
      <div className="ny-card-wrap" onClick={(e) => e.stopPropagation()}>
        <div className="ny-glow" aria-hidden="true" />

        <div className="ny-card">
          <button
            type="button"
            className="ny-close"
            onClick={dismiss}
            aria-label="Fermer la carte"
            title="Fermer"
          >
            <X size={18} />
          </button>

          <img
            src={config.imageUrl}
            alt={config.title}
            className="ny-image"
          />

          {/* Barre de progression dorée du compte à rebours */}
          <div className="ny-progress" aria-hidden="true">
            <span style={{ animationDuration: `${config.durationMs}ms` }} />
          </div>
        </div>
      </div>
    </div>
  )
}
