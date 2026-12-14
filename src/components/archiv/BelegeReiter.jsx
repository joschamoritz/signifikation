import { useMemo, useState } from 'react'
import KwicListe, { PaarBelege } from './KwicListe'
import { punkteAus, staerksteKollokatoren } from './eintragHelfer'

/**
 * Reiter „Belege“: Sätze aus dem Korpus als Keyword-in-Context. „Alle“ zeigt
 * Belege zur Basis und unterstreicht darin die typischen Kollokatoren; ein
 * gewählter Kollokator lädt Belege zu genau dieser Verbindung.
 */
export default function BelegeReiter({ slug, lemma, belege, profil, breit }) {
  const [wahl, setWahl] = useState(null)
  const auswahl = useMemo(() => staerksteKollokatoren(profil), [profil])
  // Jeder Kollokator des Profils kann im Satz unterstrichen werden, je Name einmal.
  const bekannte = useMemo(() => {
    const jeName = new Map()
    for (const p of punkteAus(profil)) {
      const key = `${p.kollokator.toLowerCase()}|${p.pos}`
      if (!jeName.has(key)) jeName.set(key, { kollokator: p.kollokator, pos: p.pos })
    }
    return [...jeName.values()]
  }, [profil])
  const kontext = breit ? 12 : 8

  const knopf = (name) => (
    <button
      key={name || 'alle'}
      type="button"
      className="ae-chip"
      aria-pressed={wahl === name}
      onClick={() => setWahl(name)}
    >
      {name || 'Alle'}
    </button>
  )

  return (
    <>
      <p className="ae-label">Aus dem Korpus</p>
      <p className="ae-hint">
        „{lemma}“ steht in der Mitte, links und rechts der Satz. Unterstrichen sind typische Kollokatoren.
        {breit ? ' Zeile anklicken' : ' Zeile antippen'} für den ganzen Satz und die Quelle.
      </p>
      {auswahl.length ? (
        <div className={`ae-chips${breit ? ' ae-chips--umbruch' : ''}`} role="group" aria-label="Belege nach Kollokator">
          {knopf(null)}
          {auswahl.map((p) => knopf(p.kollokator))}
        </div>
      ) : null}
      {wahl ? (
        <PaarBelege key={wahl} slug={slug} lemma={lemma} kollokator={wahl} anzahl={5} kontext={kontext} />
      ) : belege.length ? (
        <KwicListe belege={belege} lemma={lemma} kollokatoren={bekannte} kontext={kontext} />
      ) : (
        <p className="ae-kw-status">Zu diesem Wort liegen keine Belege vor.</p>
      )}
    </>
  )
}
