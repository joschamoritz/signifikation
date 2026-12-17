// Zugangscode eintippen oder QR-Code scannen. Das Feld steht auf der gezeichneten
// Tafel, so wie der Code vorne im Raum angezeigt wird.
//
// Genutzt vom Schüler-Einstieg (StudentJoinEntry: Vollroute /c und Klassenraum-Tab)
// und vom Lehrer-Index (ClassroomIndexStep, Eintrag „Beitreten“). Der QrScanner ist
// selbst fixed/inset:0 und darf nicht IN der Tafel stehen: Sie ist ein Container
// für Container-Queries und würde ihn einsperren.
import { useState, useRef, lazy, Suspense } from 'react'
import { navigate } from '../routing'
import { useOhneTastaturSchub } from '../../../hooks/useOhneTastaturSchub'
import Tafel, { istLang } from '../einstieg/Tafel'

const QrScanner = lazy(() => import('./QrScanner'))

// Codes sind zwei Wörter mit Bindestrich. Wer stattdessen ein Leerzeichen tippt
// oder wessen Tastatur einen Gedankenstrich setzt, kommt trotzdem an.
function normalizeCode(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[\s–—]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-/, '')
    .slice(0, 30)
}

export default function JoinCodeForm({ initialError = null }) {
  const [code, setCode]         = useState('')
  const [error, setError]       = useState(initialError)
  const [shake, setShake]       = useState(false)
  const [scanning, setScanning] = useState(false)
  const inputRef                = useRef(null)
  const ohneTastaturSchub       = useOhneTastaturSchub()

  function handleChange(e) {
    setCode(normalizeCode(e.target.value))
    if (error) setError(null)
  }

  function handlePaste(e) {
    const txt = (e.clipboardData || window.clipboardData)?.getData('text') || ''
    if (!txt) return
    e.preventDefault()
    setCode(normalizeCode(txt.trim()))
  }

  function triggerShake() {
    setShake(true)
    setTimeout(() => setShake(false), 320)
    try { inputRef.current?.focus() } catch {}
  }

  function go(raw) {
    const c = normalizeCode(raw).replace(/-$/, '')
    if (c.length < 4) {
      setError('Zugangscode zu kurz.')
      triggerShake()
      return
    }
    navigate(`/c/${encodeURIComponent(c)}`)
  }

  function handleSubmit(e) {
    e.preventDefault()
    go(code)
  }

  if (scanning) {
    return (
      <Suspense fallback={null}>
        <QrScanner
          onResult={(c) => { setScanning(false); go(c) }}
          onClose={() => setScanning(false)}
        />
      </Suspense>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Tafel>
        <label className="kr-tafel-label" htmlFor="classroom-kiosk-code">Zugangscode</label>
        <input
          id="classroom-kiosk-code"
          ref={inputRef}
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          className={`kr-code-feld${istLang(code) ? ' kr-code-feld--lang' : ''}${shake ? ' kr-ruettelt' : ''}`}
          value={code}
          onChange={handleChange}
          onPaste={handlePaste}
          {...ohneTastaturSchub}
          placeholder="wort-wort"
          maxLength={30}
          aria-invalid={!!error}
          aria-describedby={`classroom-kiosk-code-hinweis${error ? ' classroom-kiosk-code-error' : ''}`}
          data-testid="classroom-kiosk-code-input"
        />
        <span id="classroom-kiosk-code-hinweis" className="kr-tafel-hinweis">zwei Wörter mit Bindestrich</span>
      </Tafel>
      {error && (
        <p
          id="classroom-kiosk-code-error"
          role="alert"
          className="kr-fehler"
          data-testid="classroom-kiosk-code-error"
        >
          {error}
        </p>
      )}
      <div className="kr-tun">
        <button
          type="button"
          className="kr-zweit"
          onClick={() => { setError(null); setScanning(true) }}
          data-testid="classroom-kiosk-scan-btn"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 8h3v3H8zM13 13h3v3h-3zM13.5 8H16v2.5M8 13.5V16h2.5" />
          </svg>
          QR-Code scannen
        </button>
        <button
          type="submit"
          className="kr-cta"
          disabled={code.length < 4}
          data-testid="classroom-kiosk-code-submit"
        >
          Beitreten <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  )
}
