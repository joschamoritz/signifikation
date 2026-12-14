import { useId, useState } from 'react'

/**
 * Aufklappbare Anmerkung („Anm.“) im Muster der Wörterbuch-Fußnoten
 * (.test-footnote aus dictionary.css). Trägt die Erklärtexte der
 * Eintragsansicht: länger als das, was sie erklären, deshalb eingeklappt.
 */
export default function Anmerkung({ titel, children }) {
  const [offen, setOffen] = useState(false)
  const id = useId()
  return (
    <section className="test-footnote ae-anm" aria-label={`Anmerkung: ${titel}`}>
      <button
        type="button"
        className="test-footnote-toggle"
        onClick={() => setOffen((v) => !v)}
        aria-expanded={offen}
        aria-controls={id}
      >
        <span className="test-footnote-label" aria-hidden="true">Anm.</span>
        <span className="test-footnote-title">{titel}</span>
        <span className="test-footnote-chevron" aria-hidden="true">▾</span>
      </button>
      <div id={id} className={`test-footnote-body${offen ? ' open' : ''}`} role="region">
        {children}
      </div>
    </section>
  )
}

/** Die Kennzahlen des Eintrags, an mehreren Reitern gleich erklärt. */
export function KennzahlenAnmerkung({ lemma }) {
  return (
    <Anmerkung titel="Was bedeuten Frequenz, Anteil und logDice?">
      <p><strong>Kollokator</strong> ist das Partnerwort, das sich mit der Basis „{lemma}“ verbindet.</p>
      <p><strong>Frequenz</strong> ist die absolute Häufigkeit im Korpus: So oft stehen beide Wörter in dieser Beziehung zusammen.</p>
      <p><strong>Anteil</strong> ist der Anteil dieser Verbindung an allen erfassten Verbindungen der Basis.</p>
      <p><strong>logDice</strong> misst die Stärke der Verbindung (höher = typischer, theoret. Maximum 14). Ein Allerweltswort kommt oft vor, ist aber an kein bestimmtes Wort gebunden und bekommt deshalb einen niedrigen Wert.</p>
      <p><strong>Stellung</strong> ist die typische Position des Kollokators relativ zur Basis.</p>
    </Anmerkung>
  )
}
