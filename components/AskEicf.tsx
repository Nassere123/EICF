'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  X,
  Send,
  MessageCircle,
  RotateCcw,
} from 'lucide-react'
import { answer, type AskAnswer } from '@/lib/ask-engine'

interface Message {
  sender: 'bot' | 'user'
  text: string
  bullets?: string[]
  sources?: { label: string; href: string }[]
}

const initialMessages: Message[] = [
  {
    sender: 'bot',
    text: `Bonjour ! Je suis l’assistant intelligent de l’ONG EICF. Je réponds à vos questions en m’appuyant exclusivement sur notre base documentaire validée (projets, régions, rapports, partenaires).`,
  },
]

export function AskEicf() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [isTyping, setIsTyping] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [messages, isTyping, open])

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend ?? input).trim()
    if (!q || isTyping) return

    const userMsg: Message = { sender: 'user', text: q }
    const historyToSend = messages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }))
    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setInput('')
    setIsTyping(true)

    try {
      const res = await fetch('/api/ask.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, history: historyToSend }),
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.ok && typeof json.text === 'string' && json.text.trim() !== '') {
        const botMsg: Message = {
          sender: 'bot',
          text: json.text,
          bullets: Array.isArray(json.bullets) ? json.bullets : undefined,
          sources: Array.isArray(json.sources) ? json.sources : undefined,
        }
        setMessages((prev) => [...prev, botMsg])
        return
      }
      throw new Error(json?.error || 'Fallback local')
    } catch {
      // Secours automatique sur la base documentaire locale si l’API est indisponible
      const res: AskAnswer = answer(q)
      const botMsg: Message = {
        sender: 'bot',
        text: res.text,
        bullets: res.bullets,
        sources: res.sources,
      }
      setMessages((prev) => [...prev, botMsg])
    } finally {
      setIsTyping(false)
    }
  }

  const handleReset = () => {
    setMessages(initialMessages)
  }

  return (
    <>
      {/* Bouton flottant : icône Robot uniquement, sans texte */}
      {!open && (
        <button
          type="button"
          className="ask-fab"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir l’assistant intelligent EICF"
          title="Ouvrir l’assistant intelligent EICF"
        >
          <div className="orb">
            <MessageCircle size={22} />
          </div>
        </button>
      )}

      {/* Panneau de discussion */}
      {open && (
        <div className="ask-panel" role="dialog" aria-labelledby="ask-title">
          {/* En-tête */}
          <div className="ask-head">
            <div className="orb">
              <MessageCircle size={20} />
            </div>
            <div>
              <h3 id="ask-title">ASK EICF</h3>
              <p>
                <span>Base documentaire vérifiée</span> · <span>IA EICF</span>
              </p>
            </div>
            <button
              type="button"
              className="close"
              onClick={handleReset}
              title="Nouvelle conversation"
              style={{ marginRight: '6px' }}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="close"
              onClick={() => setOpen(false)}
              aria-label="Fermer la discussion"
            >
              <X size={18} />
            </button>
          </div>

          {/* Corps de la conversation */}
          <div className="ask-body" ref={bodyRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`msg ${m.sender}`}>
                <p>{m.text}</p>
                {m.bullets && m.bullets.length > 0 && (
                  <ul>
                    {m.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
                {m.sources && m.sources.length > 0 && (
                  <div className="sources">
                    <span>Sources vérifiées :</span>
                    {m.sources.map((s, i) => (
                      <Link
                        key={i}
                        href={s.href}
                        onClick={() => setOpen(false)}
                      >
                        {s.label} &rarr;
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="msg bot typing">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>

          {/* Zone de saisie */}
          <div className="ask-input">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Posez votre question à EICF..."
                aria-label="Votre question"
              />
              <button type="submit" aria-label="Envoyer">
                <Send size={15} />
              </button>
            </form>
            <small>
              L’assistant s’appuie sur les documents et projets certifiés d’EICF.
            </small>
          </div>
        </div>
      )}
    </>
  )
}
