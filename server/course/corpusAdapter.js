/**
 * server/course/corpusAdapter.js
 *
 * Bindet die echten Korpus-DBs (wortprofil.db via queryRelation, belege.db via
 * fetchBelegeRaw) an die reine resolve.js-Logik. Synchron (better-sqlite3),
 * passend zum 1-Prozess-Deployment.
 *
 * Aus pdf/generate.js (AP5) herausgelöst, damit sowohl die PDF-Pipeline als auch
 * die interaktive Kurs-API (AP8) denselben Adapter nutzen — ohne dass die
 * Request-Route das ganze PDF-Modul (html-Builder, Playwright-Renderer) zieht.
 *
 * Robust gegen fehlende DBs: queryRelation/fetchBeleg fangen Fehler ab und
 * liefern leere Ergebnisse (corpus-Items lösen dann strukturell gültig, aber
 * ohne Korpuswerte auf — kein harter Abbruch).
 */

import logger from '../logger.js'
import { queryRelation, relationRangfolge } from '../wortprofil.js'
import { fetchBelegeRaw, fetchSaetze, scoreBeleg } from '../belege.js'
import { gepruefteDetails, gepruefteSatzIds } from '../belegPruefung/details.js'
import { findePaar, satzWoerter } from './wortform.js'

/** Escaped einen String für die Verwendung in einem RegExp. */
function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Belegsätze eines Paars: die von der Belegprüfung bestätigten (dort steht die Kollokation
 * nachweislich als Abhängigkeit im Satz), sonst die normale Suche. Die Kurs-Paare reiht das
 * Admin-Werkzeug „kommende Tage prüfen“ mit ein (course/belegPaare.js).
 */
function belegPool(lemma, partner, opts) {
  const ids = gepruefteSatzIds(lemma, partner)
  const geprueft = ids ? fetchSaetze(ids).map(({ satz, quelle }) => ({ satz, quelle })) : []
  return geprueft.length ? geprueft : fetchBelegeRaw(lemma, partner, opts)
}

/**
 * Belegsätze, in denen beide Wörter eindeutig auszumachen sind (für Markieraufgaben), samt
 * Wortpositionen. Geprüfte Sätze nur, wenn die gesuchte Relation wirklich vorliegt.
 */
function markierbar(lemma, partner, relation) {
  const details = gepruefteDetails(lemma, partner)
  const ids = details ? gepruefteSatzIds(lemma, partner) : null
  const rows = ids ? fetchSaetze(ids) : []
  const pool = rows.length
    ? rows.filter(r => details[r.id] && (!relation || details[r.id].rel.includes(relation)))
        .map(r => ({ ...r, start: details[r.id].start }))
    : fetchBelegeRaw(lemma, partner, { limit: 60, prefixCollocate: relation === 'ATTR' })
  return pool.flatMap(({ satz, quelle, start }) => {
    const positionen = findePaar(satz, { basis: lemma, kollokator: partner, relation, start })
    return positionen ? [{ satz, quelle, positionen }] : []
  })
}

// Markieraufgaben: lang genug für einen ganzen Satz, kurz genug zum Lesen auf dem Handy
const MARKIER_LAENGE = { min: 6, max: 16 }
function markierScore({ satz }) {
  const woerter = satzWoerter(satz)
  const n = woerter.length
  const daneben = Math.max(0, MARKIER_LAENGE.min - n, n - MARKIER_LAENGE.max)
  // Wortungetüme („Luftschleieranlage“) machen den Satz für Lernende unnötig schwer
  const sperrig = woerter.filter(w => w.length > 14).length * 4
  return scoreBeleg(satz) - daneben - sperrig
}

/** Echter Korpus-Adapter (wortprofil.db + belege.db). */
export function makeCorpusAdapter() {
  return {
    queryRelation(q) {
      try {
        const limit = q.limit ?? 30
        // Rangfolge des Spiels (Häufigkeit × logDice, mit Korrekturschicht); ohne v2-Schema logDice
        let rows = relationRangfolge(q.lemma, q.pos, q.relation, { minFreq: q.minFrequency ?? 5 })
        if (!rows.length) rows = queryRelation(q.lemma, q.pos, q.relation, Math.max(limit, 30), q.minFrequency ?? 5, q.minLogDice ?? 0)
        if (q.filter?.singleWordOnly) rows = rows.filter(r => !/\s/.test(r.lemma))
        if (q.filter?.depPos) rows = rows.filter(r => r.pos === q.filter.depPos)
        if (Array.isArray(q.exclude) && q.exclude.length) rows = rows.filter(r => !q.exclude.includes(r.lemma))
        return rows.slice(0, limit)
      } catch (err) {
        logger.warn({ err, lemma: q?.lemma }, 'corpusAdapter: queryRelation fehlgeschlagen (DB fehlt?)')
        return []
      }
    },
    // Ein Satz zum Markieren: mit `positionen` { basis, kollokator } (Wortnummern), wenn beide
    // Wörter eindeutig sind; sonst der beste Satz ohne Positionen.
    fetchBeleg(lemma, partner, { relation } = {}) {
      if (!lemma || !partner) return null
      try {
        const eindeutig = markierbar(lemma, partner, relation)
        if (eindeutig.length) return [...eindeutig].sort((a, b) => markierScore(b) - markierScore(a))[0]
        const rows = belegPool(lemma, partner, { limit: 12 })
        if (!rows.length) return null
        // Besten Satz wählen statt blind den ersten: viele Korpus-Belege sind
        // abgeschnittene Fragmente (z. B. „Februar eine Entscheidung treffen.“).
        // Wir bevorzugen einen vollständig wirkenden Satz.
        return [...rows].sort((a, b) => scoreBeleg(b.satz) - scoreBeleg(a.satz))[0] ?? rows[0]
      } catch (err) {
        logger.warn({ err, lemma, partner }, 'corpusAdapter: fetchBeleg fehlgeschlagen (DB fehlt?)')
        return null
      }
    },
    // Mehrere möglichst vollständige Belegsätze (AP21-QA „Anschaulichkeit“):
    // Relevanz-Pool holen, nach Vollständigkeit sortieren, die besten `limit` nehmen.
    //
    // adjacent=true → attributive Adjektiv+Nomen-Belege („scharfe Kritik“):
    // Der exakte Lemma-Token „scharf“ trifft nur die Adverbform; daher Präfix-
    // Suche (scharf*) + Nachfilter auf Adjazenz (flektiertes Adjektiv DIREKT vor
    // dem Nomen). partner = Adjektiv-Lemma, lemma = Nomen.
    fetchBelege(lemma, partner, { limit = 3, adjacent = false } = {}) {
      if (!lemma || !partner) return []
      const clean = r => ({ ...r, satz: r.satz.replace(/\s+/g, ' ').trim() })
      try {
        if (adjacent) {
          const pool = belegPool(lemma, partner, { limit: 60, prefixCollocate: true })
          const re = new RegExp(`\\b${escapeRegExp(partner)}\\w*\\s+${escapeRegExp(lemma)}\\w*\\b`, 'i')
          return pool
            .filter(r => re.test(r.satz))
            .sort((a, b) => scoreBeleg(b.satz) - scoreBeleg(a.satz))
            .slice(0, limit)
            .map(clean)
        }
        const rows = belegPool(lemma, partner, { limit: 15 })
        return [...rows]
          .sort((a, b) => scoreBeleg(b.satz) - scoreBeleg(a.satz))
          .slice(0, limit)
          .map(clean)
      } catch (err) {
        logger.warn({ err, lemma, partner }, 'corpusAdapter: fetchBelege fehlgeschlagen (DB fehlt?)')
        return []
      }
    },
  }
}

export default makeCorpusAdapter
