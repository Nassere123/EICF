'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { X } from 'lucide-react'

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

const DISPLAY_DURATION_MS = 5500
const EXIT_ANIMATION_MS = 450

export function NewYearGreeting() {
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

  // Déclenchement à chaque ouverture de la page d'accueil (jusqu'au 31 janvier 2027)
  useEffect(() => {
    const now = new Date()
    const expiry = new Date('2027-02-01T00:00:00Z')
    if (now >= expiry) return

    setVisible(true)
    setClosing(false)

    closeTimerRef.current = window.setTimeout(() => {
      dismiss()
    }, DISPLAY_DURATION_MS)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [dismiss])

  // Animation canon à confettis / serpentins (Canvas 2D, 60fps)
  useEffect(() => {
    if (!visible) return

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
  }, [visible])

  if (!visible) return null

  return (
    <div
      className={`ny-overlay ${closing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Meilleurs Vœux 2027 — ONG EICF"
      onClick={dismiss}
    >
      {/* Confettis & éclats au-dessus du fond */}
      <canvas ref={canvasRef} className="ny-confetti-canvas" aria-hidden="true" />

      {/* Carte Meilleurs Vœux centrée */}
      <div className="ny-card-wrap" onClick={(e) => e.stopPropagation()}>
        <div className="ny-glow" aria-hidden="true" />

        <div className="ny-card">
          <button
            type="button"
            className="ny-close"
            onClick={dismiss}
            aria-label="Fermer les vœux"
            title="Fermer"
          >
            <X size={18} />
          </button>

          <img
            src="/images/voeux-2027.jpg"
            alt="ONG EICF — Meilleurs Vœux 2027, joyeuses fêtes de fin d’année à tous et à toutes"
            className="ny-image"
          />

          {/* Barre de progression dorée du compte à rebours */}
          <div className="ny-progress" aria-hidden="true">
            <span style={{ animationDuration: `${DISPLAY_DURATION_MS}ms` }} />
          </div>
        </div>
      </div>
    </div>
  )
}
