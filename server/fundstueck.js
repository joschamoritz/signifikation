/**
 * Fundstücke (seit 2026-12-17): ein besonderer Korpusbeleg am Tag.
 *
 * Unter den Kollokationen-Paaren eines Tages wird höchstens eins markiert, dessen geprüfte Belege
 * einen Satz aus der Literatur mit bekanntem Autor enthalten („Büchner: Danton's Tod. 1835“). In der
 * Auflösung trägt das Wort eine Marke, das Belege-Fenster zeigt den Satz zuoberst.
 *
 * Grundlage sind nur Sätze, die die Belegprüfung bestanden hat (belegPruefung/details.js): Dann steht
 * die Kollokation wirklich im Satz. Ausgezählt am 17.12.2026 (40 Archivwörter, 400 Paare, Pool vor
 * der Prüfung): Die Kriterien greifen bei 8 % der Paare, knapp jedes zweite Wort hat eins.
 *
 * Gerechnet wird im Hintergrund (jobs/fundstueckVorbereiten.js) für heute und morgen, Paar für Paar
 * mit Pause, weil die Belege-DB synchron liest. /heute und /belege lesen nur den Merker.
 */
import logger from './logger.js'
import { fetchSaetzeMitKorpus, belegAusZeile, scoreBeleg } from './belege.js'
import { gepruefteSatzIds } from './belegPruefung/details.js'

// Korpora mit Quellenangabe „Autor: Werk. Jahr“
export const FUNDSTUECK_KORPORA = new Set(['dta_kern', 'dta_erweiterungen', 'dta-novellenschatz', 'dta-stimm-los', 'dibilit'])
// DiBiLit nennt teils das Jahr der Ausgabe („Alberti: Im Suff. 1981“), das Jahr bleibt dort weg
const JAHR_UNSICHER = new Set(['dibilit'])
const NACHSCHLAGEWERK = /Lexikon|Wörterbuch|Encyklop|Enzyklop|Handbuch/i
// Ziffern und Guillemets: Fußnoten, Seitenzahlen, Tabellen, OCR-Reste
const UNRUHIG = /[«»0-9]/
const MIN_QUALITAET = 5

/** „Büchner: Danton's Tod. 1835“ → { autor: 'Büchner', werk: "Danton's Tod" }; null ohne Autor. */
export function autorUndWerk(ref) {
  const m = /^([^:[\]]{2,40}): ([^[\]]+?)\.?(?: \d{4})?$/.exec(String(ref ?? '').trim())
  if (!m) return null
  const autor = m[1].trim()
  const werk = m[2].trim().replace(/\.$/, '')
  if (/^N\.\s*N\.?$/.test(autor) || !werk || NACHSCHLAGEWERK.test(werk)) return null
  return { autor, werk }
}

/** Taugt eine Zeile aus fetchSaetzeMitKorpus() als Fundstück? */
export function istFundstueck(row) {
  if (!row || !FUNDSTUECK_KORPORA.has(row.korpus)) return false
  if (UNRUHIG.test(row.satz) || scoreBeleg(row.satz) < MIN_QUALITAET) return false
  return autorUndWerk(row.ref) != null
}

function hash32(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const pause = () => new Promise((resolve) => setImmediate(resolve))

// Kalt kostet ein Satz aus der Belege-DB einige Millisekunden (gemessen ~200 ms je Paar mit ~50
// geprüften Sätzen). In Häppchen gelesen, damit der Server zwischendurch Anfragen beantwortet.
const HAEPPCHEN = 5
async function liesSaetze(ids, saetze) {
  const rows = []
  for (let i = 0; i < ids.length; i += HAEPPCHEN) {
    rows.push(...saetze(ids.slice(i, i + HAEPPCHEN)))
    await pause()
  }
  return rows
}

/**
 * Fundstück eines Tages: je Paar der beste passende Satz, dann ein Paar, ausgelost über das Datum.
 *
 * @param {string} datum
 * @param {Array<{lemma: string, runden?: {kollokatoren?: Array<{wort: string}>}}>} lemmata
 * @returns {Promise<{basis, kollokator, satzId, autor, werk, jahr}|null>}
 */
export async function berechneFundstueck(datum, lemmata, { satzIds = gepruefteSatzIds, saetze = fetchSaetzeMitKorpus } = {}) {
  const kandidaten = []
  for (const l of lemmata) {
    for (const k of l.runden?.kollokatoren ?? []) {
      const ids = satzIds(l.lemma, k.wort)
      if (!ids?.length) continue
      const beste = (await liesSaetze(ids, saetze))
        .filter(istFundstueck)
        .sort((a, b) => scoreBeleg(b.satz) - scoreBeleg(a.satz) || a.id - b.id)[0]
      if (beste) kandidaten.push({ basis: l.lemma, kollokator: k.wort, row: beste })
    }
  }
  if (!kandidaten.length) return null
  const { basis, kollokator, row } = kandidaten[hash32(datum) % kandidaten.length]
  return {
    basis,
    kollokator,
    satzId: row.id,
    ...autorUndWerk(row.ref),
    jahr: JAHR_UNSICHER.has(row.korpus) ? null : row.jahr ?? null,
  }
}

// datum → Fundstück oder null (berechnet, keins gefunden); fehlender Eintrag = noch nicht berechnet
const merker = new Map()

/** Fundstück-Wort eines Tages für /heute: { basis, kollokator } oder null. */
export function fundstueckFuer(datum) {
  const f = merker.get(datum)
  return f ? { basis: f.basis, kollokator: f.kollokator } : null
}

/**
 * Rechnet die Tage, ältere Einträge fallen weg. Ein gefundenes Fundstück bleibt stehen, solange sein
 * Paar zum Tag gehört: Neue Prüfergebnisse würden die Auslosung sonst verschieben, und der Stern
 * spränge mitten am Tag zu einem anderen Wort.
 */
export async function bereiteFundstueckeVor(tage) {
  for (const { datum, lemmata } of tage) {
    const bisher = merker.get(datum)
    if (bisher && lemmata.some((l) => l.lemma === bisher.basis && l.runden?.kollokatoren?.some((k) => k.wort === bisher.kollokator))) continue
    try {
      merker.set(datum, await berechneFundstueck(datum, lemmata))
    } catch (err) {
      logger.warn({ err, datum }, 'Fundstück nicht berechnet')
    }
  }
  const behalten = new Set(tage.map((t) => t.datum))
  for (const datum of merker.keys()) if (!behalten.has(datum)) merker.delete(datum)
}

/**
 * Fundstück-Beleg für /belege, falls das Paar an einem vorbereiteten Tag das Fundstück trägt:
 * { tokens, quelle, fundstueck: { autor, werk, jahr } } oder null.
 */
export function fundstueckBeleg(lemma, collocate) {
  const basis = String(lemma).toLowerCase()
  const kollokator = String(collocate).toLowerCase()
  for (const f of merker.values()) {
    if (!f || f.basis.toLowerCase() !== basis || f.kollokator.toLowerCase() !== kollokator) continue
    const [row] = fetchSaetzeMitKorpus([f.satzId])
    if (!row) return null
    return { ...belegAusZeile(row, lemma, collocate), fundstueck: { autor: f.autor, werk: f.werk, jahr: f.jahr } }
  }
  return null
}

export function __setzeFundstueckFuerTests(datum, wert) {
  if (wert === undefined) merker.delete(datum)
  else merker.set(datum, wert)
}
