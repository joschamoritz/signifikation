/**
 * server/course/loesbarkeit.js
 *
 * Prüft, ob eine aufgelöste Kurs-Aufgabe (resolveItemInteractive) lösbar ist: Zählt die
 * hinterlegte Lösung in der Oberfläche als richtig, und gibt es genau eine? Anlass waren elf
 * Aufgaben, bei denen die Musterlösung als falsch galt (Kurs-Review 2026-12-15).
 *
 * Genutzt vom Test (course.loesbarkeit.test.js, eingefrorene Korpusdaten) und von
 * scripts/kurs-korpusdaten.mjs, das dieselbe Prüfung gegen die echten Datenbanken fährt.
 * Die Auswertungsregeln spiegeln src/components/course/games/*.jsx.
 */

import { fmtFrequency, fmtLogDice } from './resolve.js'
import { ohneSatzzeichen, satzWoerter } from './wortform.js'

const LABEL_AUFGABEN = new Set(['S-P-O', 'kopf-dependent', 'felder', 'wortart'])
const norm = (s) => String(s ?? '').toLowerCase().trim()
const doppelte = (liste) => [...new Set(liste.map(norm).filter((x, i, a) => a.indexOf(x) !== i))]

/** Welche Oberfläche die Aufgabe bekommt (wie TaskPlayer.registryKey). */
function oberflaeche({ format, payload: p = {} }) {
  if (LABEL_AUFGABEN.has(p.markTask)) return 'LABEL'
  if (p.markTask === 'kollokation') return 'F2'
  if (Array.isArray(p.annotations)) return 'ANNOTATE'
  if (Array.isArray(p.lines)) return 'KWIC'
  if (Array.isArray(p.chunks) && p.verb) return 'VERSCHIEBE'
  if (Array.isArray(p.table) && Array.isArray(p.questions)) return 'F5'
  return format
}

function pruefeZuordnen({ payload, solution }) {
  const fehler = []
  const karten = payload.candidates ?? []
  const anker = (payload.anchors ?? []).map(a => a.id)
  doppelte(karten.map(k => k.label)).forEach(l => fehler.push(`Karte „${l}“ doppelt`))
  const vergeben = []
  for (const a of anker) {
    const ids = solution?.map?.[a]
    if (!Array.isArray(ids) || !ids.length) { fehler.push(`keine Lösung für Anker ${a}`); continue }
    if (!payload.multiplePerAnchor && ids.length > 1) fehler.push(`Anker ${a} nimmt nur eine Karte, Lösung hat ${ids.length}`)
    vergeben.push(...ids)
  }
  vergeben.filter(id => !karten.some(k => k.id === id)).forEach(id => fehler.push(`Lösungskarte ${id} gibt es nicht`))
  if (new Set(vergeben).size !== vergeben.length) fehler.push('Karte steht in der Lösung mehrfach')
  if (anker.length === 1 && vergeben.length === karten.length) fehler.push('alle Karten passen, es gibt nichts zu entscheiden')
  return fehler
}

/** Markieren und Beschriften: jede Stelle mit Wortpositionen, keine doppelt belegt. */
function pruefeStellen({ payload, solution }, { mitLabel }) {
  const woerter = satzWoerter(payload.sentence)
  if (!woerter.length) return ['kein Satz']
  const spans = solution?.spans ?? []
  if (!spans.length) return ['keine Lösungsstellen']
  const fehler = []
  const belegt = new Map()
  for (const s of spans) {
    const [von, bis] = s.tokenRange ?? []
    if (!Number.isInteger(von) || !(bis > von) || bis > woerter.length) {
      fehler.push(`„${s.label}“ ohne gültige Wortposition – die Oberfläche rät dann über Wortanfänge`)
      continue
    }
    for (let i = von; i < bis; i++) {
      if (belegt.has(i)) fehler.push(`„${woerter[i]}“ ist doppelt belegt`)
      belegt.set(i, s.label)
    }
    const gezeigt = woerter.slice(von, bis).map(ohneSatzzeichen).join(' ')
    const erwartet = String(s.text ?? gezeigt).split(/\s+/).map(ohneSatzzeichen).join(' ')
    if (gezeigt !== erwartet) fehler.push(`Lösung „${erwartet}“, an der Stelle steht „${gezeigt}“`)
  }
  if (mitLabel) {
    const labels = payload.labels ?? []
    spans.filter(s => !labels.includes(s.label)).forEach(s => fehler.push(`Beschriftung „${s.label}“ steht nicht zur Wahl`))
    labels.filter(l => !spans.some(s => s.label === l)).forEach(l => fehler.push(`Beschriftung „${l}“ kommt in der Lösung nicht vor`))
  }
  return fehler
}

function pruefeVarianten({ payload, solution }) {
  const varianten = payload.variants ?? []
  const fehler = doppelte(varianten.map(v => v.label)).map(l => `Variante „${l}“ doppelt`)
  const richtig = solution?.preferred ?? []
  if (varianten.length < 2) fehler.push('weniger als zwei Varianten')
  if (!richtig.length) fehler.push('keine Variante gilt als richtig')
  if (richtig.length && richtig.length >= varianten.length) fehler.push('alle Varianten gelten als richtig')
  if (richtig.some(id => !varianten.some(v => v.id === id))) fehler.push('Lösungsvariante gibt es nicht')
  return fehler
}

function pruefeOptionen({ payload, solution }) {
  const optionen = payload.options ?? []
  const fehler = doppelte(optionen.map(o => o.label)).map(l => `Option „${l}“ doppelt`)
  if (optionen.length < 2) fehler.push('weniger als zwei Optionen')
  if (!optionen.some(o => o.id === solution?.correctOptionId)) fehler.push('die richtige Option gibt es nicht')
  return fehler
}

function pruefeKonkordanz(aufgabe) {
  const { payload, solution } = aufgabe
  const fehler = pruefeOptionen(aufgabe)
  const saetze = (payload.lines ?? []).map(l => norm(l.satz))
  if (saetze.length < 3) fehler.push(`nur ${saetze.length} Belegzeilen`)
  if (new Set(saetze).size !== saetze.length) fehler.push('Belegzeile doppelt')
  for (const o of payload.options ?? []) {
    const anfang = norm(o.label).slice(0, 4)
    const treffer = saetze.filter(s => s.split(/[^\p{L}]+/u).some(w => w.startsWith(anfang))).length
    if (o.id !== solution?.correctOptionId && treffer >= saetze.length / 2) fehler.push(`auch „${o.label}“ steht in den meisten Zeilen`)
  }
  return fehler
}

function pruefeDatenblick({ payload, solution }) {
  const zeilen = payload.table ?? []
  const fehler = doppelte(zeilen.map(z => z.verbindung)).map(z => `Zeile „${z}“ doppelt`)
  if (zeilen.length < 2) fehler.push('weniger als zwei Zeilen')
  const gewaehlt = []
  for (const frage of payload.questions ?? []) {
    const antwort = solution?.answers?.[frage.id]
    if (frage.kind === 'pick-row') {
      const treffer = zeilen.filter(z => norm(z.verbindung) === norm(antwort))
      if (treffer.length !== 1) { fehler.push(`${frage.id}: Lösung „${antwort}“ passt auf ${treffer.length} Zeilen`); continue }
      gewaehlt.push(norm(antwort))
    } else if (!antwort?.rubric?.criteria?.length) {
      fehler.push(`${frage.id}: kein Erwartungshorizont`)
    }
  }
  doppelte(gewaehlt).forEach(z => fehler.push(`zwei Fragen mit derselben Antwort „${z}“`))
  // Höchstwerte dürfen in der Anzeige nicht gleich aussehen
  for (const [feld, zeige] of [['frequency', fmtFrequency], ['logDice', fmtLogDice]]) {
    const werte = zeilen.map(z => z[feld]).filter(Number.isFinite)
    if (werte.length !== zeilen.length) continue
    const spitze = zeige(Math.max(...werte))
    if (werte.filter(w => zeige(w) === spitze).length > 1) fehler.push(`Höchstwert ${spitze} (${feld}) steht zweimal in der Tabelle`)
  }
  return fehler
}

const PRUEFUNGEN = {
  F1: pruefeZuordnen,
  F2: (a) => pruefeStellen(a, { mitLabel: false }),
  LABEL: (a) => pruefeStellen(a, { mitLabel: true }),
  F3: pruefeVarianten,
  F4: pruefeOptionen,
  F5: pruefeDatenblick,
  KWIC: pruefeKonkordanz,
  ANNOTATE: ({ payload }) => (payload.annotations.filter(a => a.wrong).length === 1 ? [] : ['nicht genau ein Fehler zu finden']),
  VERSCHIEBE: ({ payload, solution }) => {
    const ids = payload.chunks.map(c => c.id)
    const gueltig = solution?.validVorfeld ?? []
    return gueltig.length && gueltig.every(id => ids.includes(id)) ? [] : ['gültige Vorfeld-Teile fehlen']
  },
}

/** Leere Platzhalter („—“ in Anführungszeichen) und übrig gebliebene {{…}} in den Texten. */
function pruefeTexte({ prompt, payload, solution, feedback }) {
  const text = JSON.stringify([prompt, payload, solution, feedback])
  const fehler = []
  if (/„—“|logDice —|\(f —\)/.test(text)) fehler.push('Platzhalter ohne Wert')
  const offen = text.match(/\{\{(?!\s*(?:selected|chosen)\.)[^}]*\}\}/)
  if (offen) fehler.push(`Platzhalter ${offen[0]} nicht ersetzt`)
  return fehler
}

/**
 * @param {object} aufgabe  Ergebnis von resolveItemInteractive
 * @param {object} [item]   Roh-Aufgabe; mit ihr wird auch der Kontrast häufig/fest geprüft
 * @returns {string[]} gefundene Mängel, leer = lösbar
 */
export function pruefeLoesbarkeit(aufgabe, item = null) {
  const art = oberflaeche(aufgabe)
  const pruefe = PRUEFUNGEN[art]
  const fehler = pruefe ? pruefe(aufgabe) : [`unbekannte Aufgabenform ${art}`]
  const anzahl = item?.bindings?.answer?.length ?? 0
  if (art === 'F1' && item?.source === 'corpus-template') {
    const richtig = Object.values(aufgabe.solution?.map ?? {}).flat().length
    if (richtig !== anzahl) fehler.push(`${richtig} richtige Karten statt ${anzahl}`)
  }
  return [...fehler, ...pruefeTexte(aufgabe)]
}
