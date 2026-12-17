import { hapticLight } from '../utils/haptics'
import '../styles/weiterleiste.css'

// Schwebende Leiste am Ende einer Kollokationen-Runde (2026-12-17). Sie sitzt
// wie die Tab-Leiste der Startseite unten über dem Inhalt, damit der nächste
// Schritt ohne Scrollen erreichbar ist: links „Start“, rechts eine oder zwei
// Weiter-Aktionen (nächstes Wort · eigenes Wort · nächster Spielmodus).
//
// actions: [{ key, overline, label, onClick, primary }]
// – primary: rote Hauptaktion mit „→“; sonst ruhige Zweitaktion in Tinte.

function HomeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11.5L12 3l9 8.5" />
      <path d="M5 9.5V20a.5.5 0 00.5.5H9v-5h6v5h3.5a.5.5 0 00.5-.5V9.5" />
    </svg>
  )
}

export default function WeiterLeiste({ onHome, actions = [] }) {
  const click = (fn) => () => { hapticLight(); fn?.() }

  return (
    <nav className="weiter-leiste" aria-label="Wie geht es weiter?">
      <button type="button" className="weiter-leiste-home" onClick={click(onHome)} aria-label="Zur Startseite">
        <HomeIcon />
        <span className="weiter-leiste-home-label" aria-hidden="true">Start</span>
      </button>
      {actions.map(({ key, overline, label, onClick, primary }) => (
        <button
          key={key}
          type="button"
          className={`weiter-leiste-action${primary ? ' weiter-leiste-action--primary' : ''}`}
          onClick={click(onClick)}
          aria-label={overline ? `${overline}: ${label}` : label}
        >
          {overline && <span className="weiter-leiste-overline" aria-hidden="true">{overline}</span>}
          <span className="weiter-leiste-label" aria-hidden="true">
            {label}
            {primary && <span className="weiter-leiste-arrow">→</span>}
          </span>
        </button>
      ))}
    </nav>
  )
}
