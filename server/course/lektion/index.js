/**
 * server/course/lektion/index.js
 *
 * Verzeichnis der Stationen in der neuen Bauart (Sehen, Entdecken, Üben,
 * Anwenden). Der Inhalt geht über GET /stations/:id/lektion direkt aus dem Code
 * an die App. In course_tasks steht je Aufgabe nur eine Zeile als Anker für
 * Ergebnisse und Fortschritt (aufgabenZeilen). Ausgelieferte App-Versionen
 * kennen diese Stationen nicht und zeigen sie deshalb auch nicht an.
 */

import haeufigUndFest from './haeufig-und-fest.js'

export const LEKTIONEN = [haeufigUndFest]

/** Stufen mit eigenem Inhalt. DaZ ist hier eine zuschaltbare Hilfe, keine Stufe. */
export const LEKTION_STUFEN = ['SekI', 'SekII', 'LK']

// course_tasks.format kennt nur F1–F5 (CHECK in Migration 0017). Die Spalte
// dient hier nur der groben Einordnung, maßgeblich ist `typ`.
const FORMAT = { zuordnen: 'F1', wahl: 'F3', text: 'F4', regler: 'F5', rechnen: 'F5', karte: 'F5', setzen: 'F5' }

/** Aufgaben einer Lektion in der Form, die seed.js#itemToColumns erwartet. */
export function aufgabenZeilen(lektion) {
  return LEKTION_STUFEN.flatMap((level) => lektion.aufgaben[level].map((a) => ({
    id: a.id,
    level,
    format: FORMAT[a.typ],
    source: 'static',
    prompt: a.kurz,
    payload: { typ: a.typ },
  })))
}

/** Auslieferung einer Stufe oder null, wenn die Station keine Lektion ist. */
export function getLektion(id, level) {
  const lektion = LEKTIONEN.find((l) => l.station.id === id)
  if (!lektion) return null
  const { station, unterzeile, glossar, merksatz, sehen, partner, quelle, aufgaben } = lektion
  return {
    station: { id: station.id, orderNo: station.orderNo, title: station.title, unterzeile },
    level,
    glossar,
    merksatz: merksatz[level],
    sehen: { ...sehen, einstieg: sehen.einstieg[level], zusatz: sehen.zusatz[level] },
    partner,
    quelle,
    aufgaben: aufgaben[level],
  }
}
