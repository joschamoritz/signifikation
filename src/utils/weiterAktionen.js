// Aktionen der Weiter-Leiste am Ende einer Kollokationen-Runde.
// Gibt es noch ein ungespieltes Wort, führt die Leiste direkt dorthin. Sind
// alle Tageswörter gespielt, lockt sie zum eigenen Wort und – solange einer
// offen ist – zum nächsten Spielmodus (dann die Hauptaktion).
//
// weiter: { lemma, onLemma, mode: { label, onPlay }, onCustom } | null
export function weiterAktionen(weiter, lemma) {
  if (!weiter) return []
  if (weiter.lemma && weiter.onLemma) {
    return [{
      key: 'wort',
      overline: 'Nächstes Wort',
      label: weiter.lemma.lemma,
      onClick: () => weiter.onLemma(weiter.lemma),
      primary: true,
    }]
  }
  const aktionen = []
  if (weiter.onCustom) {
    aktionen.push({
      key: 'eigenes',
      overline: lemma?.isCustom ? 'Noch eins?' : 'Alle gespielt',
      label: 'Eigenes Wort',
      onClick: weiter.onCustom,
      primary: !weiter.mode,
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

// Erster noch offener Spielmodus in Startseiten-Reihenfolge ② → ③ → ④.
export function naechsterModus(modi) {
  return modi.find((m) => m.available && !m.played) ?? null
}
