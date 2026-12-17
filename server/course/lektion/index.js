/**
 * server/course/lektion/index.js
 *
 * Verzeichnis der Stationen in der neuen Bauart (Sehen, Entdecken, Üben,
 * Anwenden). Der Inhalt geht über GET /stations/:id/lektion direkt aus dem Code
 * an die App. In course_tasks steht je Aufgabe nur eine Zeile als Anker für
 * Ergebnisse und Fortschritt (aufgabenZeilen). Ausgelieferte App-Versionen
 * kennen diese Stationen nicht und zeigen sie deshalb auch nicht an.
 *
 * orderNo zählt 6 bis 11 in der Reihenfolge, in der die Stationen entstanden sind.
 * Welche Nummer die App zeigt, steht in KursTab.jsx (KURS_MODULES).
 */

import bauplaene from './bauplaene.js'
import ersteWortpaare from './erste-wortpaare.js'
import haeufigUndFest from './haeufig-und-fest.js'
import imKorpus from './im-korpus.js'
import werkstatt from './werkstatt.js'
import wortpaare from './wortpaare.js'

export const LEKTIONEN = [haeufigUndFest, wortpaare, bauplaene, imKorpus, werkstatt, ersteWortpaare]

/**
 * Stufen, zu denen eine Station Aufgaben hat. Bei ① bis ⑤ sind das Sek I, Sek II
 * und LK; DaZ ist dort eine zuschaltbare Hilfe. Nur der Einstieg hat die Stufe DaZ.
 */
export const stufenVon = (lektion) => ['DaZ', 'SekI', 'SekII', 'LK'].filter((s) => lektion.aufgaben[s])

// course_tasks.format kennt nur F1–F5 (CHECK in Migration 0017). Die Spalte
// dient hier nur der groben Einordnung, maßgeblich ist `typ`.
const FORMAT = { zuordnen: 'F1', wahl: 'F3', text: 'F4', regler: 'F5', rechnen: 'F5', karte: 'F5', setzen: 'F5', finden: 'F2', ersetzen: 'F2', bauen: 'F2' }

/** Aufgaben einer Lektion in der Form, die seed.js#itemToColumns erwartet. */
export function aufgabenZeilen(lektion) {
  return stufenVon(lektion).flatMap((level) => lektion.aufgaben[level].map((a) => ({
    id: a.id,
    level,
    format: FORMAT[a.typ],
    source: 'static',
    prompt: a.kurz,
    payload: { typ: a.typ },
  })))
}

/** Auslieferung einer Stufe oder null, wenn es die Station oder die Stufe nicht gibt. */
export function getLektion(id, level) {
  const lektion = LEKTIONEN.find((l) => l.station.id === id)
  if (!lektion?.aufgaben[level]) return null
  const { station, unterzeile, glossar, merksatz, sehen, partner, nachschlagen, quelle, aufgaben } = lektion
  return {
    station: { id: station.id, orderNo: station.orderNo, title: station.title, unterzeile },
    level,
    glossar,
    merksatz: merksatz[level],
    sehen: sehen && { ...sehen, einstieg: sehen.einstieg[level], zusatz: sehen.zusatz[level] },
    partner,
    nachschlagen,
    quelle: typeof quelle === 'string' ? quelle : quelle[level],
    aufgaben: aufgaben[level],
  }
}
