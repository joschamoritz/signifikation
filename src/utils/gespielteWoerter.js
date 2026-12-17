// Gespielte Kollokationen-Wörter für die Markierung im Archiv (seit 2026-12-17).
//
// Quelle sind die Tagesstände auf dem Gerät: `sig_<JJJJ-MM-TT>` hält je Tag die
// gespielten Wörter mit Punkten und Medaille (dailyProgress.js › savePlayedGame).
// Der Server kennt Kollokationen nur je Tag, nicht je Wort – die Markierung gilt
// deshalb nur auf diesem Gerät.

import { MONTHS } from './homeUtils'

const TAGESSTAND = /^sig_(\d{4}-\d{2}-\d{2})$/

function eintraege(wert) {
  try {
    const liste = JSON.parse(wert)
    return Array.isArray(liste) ? liste : []
  } catch {
    return []
  }
}

/**
 * Bestes Ergebnis je Wort über alle gespeicherten Tage.
 * Gleiche Punktzahl: das spätere Datum gewinnt.
 * @param {Storage} speicher
 * @returns {Map<string, { datum: string, punkte: number, medaille: string }>}
 */
export function leseGespielteWoerter(speicher = globalThis.localStorage) {
  const ergebnis = new Map()
  if (!speicher) return ergebnis
  let schluessel = []
  try {
    schluessel = Array.from({ length: speicher.length }, (_, i) => speicher.key(i))
  } catch {
    return ergebnis
  }
  for (const key of schluessel) {
    const treffer = TAGESSTAND.exec(key ?? '')
    if (!treffer) continue
    const datum = treffer[1]
    for (const spiel of eintraege(speicher.getItem(key))) {
      if (!spiel?.lemma) continue
      const punkte = Number(spiel.total) || 0
      const bisher = ergebnis.get(spiel.lemma)
      if (bisher && (bisher.punkte > punkte || (bisher.punkte === punkte && bisher.datum > datum))) continue
      ergebnis.set(spiel.lemma, { datum, punkte, medaille: spiel.medal?.label ?? '' })
    }
  }
  return ergebnis
}

/**
 * Zeile für die Wortseite: „Gespielt am 3. Dezember · Gold“.
 * Das Jahr nur, wenn es nicht das laufende ist; „Teilgenommen“ ohne Medaille.
 */
export function gespieltText({ datum, medaille }, heute = new Date()) {
  const [jahr, monat, tag] = datum.split('-').map(Number)
  const jahrTeil = jahr === heute.getFullYear() ? '' : ` ${jahr}`
  const medailleTeil = medaille && medaille !== 'Teilgenommen' ? ` · ${medaille}` : ''
  return `Gespielt am ${tag}. ${MONTHS[monat - 1]}${jahrTeil}${medailleTeil}`
}
