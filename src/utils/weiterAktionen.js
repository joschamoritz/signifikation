// Aktionen der Weiter-Leiste am Ende einer Runde (Kollokationen, Wort-Zwilling).
// Gibt es im selben Modus noch etwas Ungespieltes, führt die Leiste direkt
// dorthin. Sonst lockt sie zum eigenen Wort/Paar und – solange einer offen
// ist – zum nächsten Spielmodus (dann die Hauptaktion).
//
// weiter: {
//   next:        { overline, label, onPlay } | null   – nächstes Wort/Paar
//   mode:        { label, onPlay } | null             – nächster offener Spielmodus
//   onCustom:    () => void                           – eigenes Wort/Paar
//   customLabel: 'Eigenes Wort' | 'Eigenes Paar'
//   isCustom:    true, wenn gerade ein eigenes Wort gespielt wurde
//   onDayComplete: () => void                         – Tagesbilanz (Startseite + Tagesabschluss)
// } | null
//
// Ist alles gespielt (kein nächstes Wort, kein offener Modus), wird die
// Tagesbilanz zur Hauptaktion; das eigene Wort bleibt daneben.
export function weiterAktionen(weiter) {
  if (!weiter) return []
  if (weiter.next) {
    return [{
      key: 'next',
      overline: weiter.next.overline,
      label: weiter.next.label,
      onClick: weiter.next.onPlay,
      primary: true,
    }]
  }
  const tagFertig = !weiter.mode && !!weiter.onDayComplete
  const aktionen = []
  if (weiter.onCustom) {
    aktionen.push({
      key: 'eigenes',
      overline: weiter.isCustom || tagFertig ? 'Noch eins?' : 'Alle gespielt',
      label: weiter.customLabel ?? 'Eigenes Wort',
      onClick: weiter.onCustom,
      primary: !weiter.mode && !tagFertig,
    })
  }
  if (tagFertig) {
    aktionen.push({
      key: 'tag',
      overline: 'Heute geschafft',
      label: 'Tagesbilanz',
      onClick: weiter.onDayComplete,
      primary: true,
    })
  }
  if (weiter.mode) {
    aktionen.push({
      key: 'modus',
      overline: 'Nächster Modus',
      label: weiter.mode.label,
      onClick: weiter.mode.onPlay,
      primary: true,
    })
  }
  return aktionen
}

// Nächstes ungespieltes Tageswort nach dem aktuellen (in Tagesreihenfolge,
// zyklisch); danach das Wort der Woche, falls noch offen.
export function naechstesLemma({ lemmata = [], spezialLemma = null, playedIds = [], currentId = null }) {
  const offen = (l) => l && l.id !== currentId && !playedIds.includes(l.id)
  const start = lemmata.findIndex((l) => l.id === currentId)
  const reihe = start >= 0 ? [...lemmata.slice(start + 1), ...lemmata.slice(0, start)] : lemmata
  return reihe.find(offen) ?? (offen(spezialLemma) ? spezialLemma : null)
}

// Erster noch offener Spielmodus nach dem aktuellen, in Startseiten-
// Reihenfolge ① → ② → ③ → ④ und zyklisch weiter (nach ④ wieder ①).
// modi: [{ key, available, played, … }] in Startseiten-Reihenfolge.
export function naechsterModus(modi, currentKey = null) {
  const start = modi.findIndex((m) => m.key === currentKey)
  const reihe = start >= 0 ? [...modi.slice(start + 1), ...modi.slice(0, start)] : modi
  return reihe.find((m) => m.available && !m.played) ?? null
}
