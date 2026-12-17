/**
 * Jede Aufgabe der Stationen ①–⑤ muss lösbar sein: Die hinterlegte Lösung gilt in der Oberfläche
 * als richtig, und es gibt genau eine. Grundlage sind echte, eingefrorene Korpusdaten.
 *
 * Fehlt eine Abfrage oder passt sie nicht mehr: `node scripts/kurs-korpusdaten.mjs`
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fmtFrequency, fmtLogDice, resolveItem, resolveItemInteractive } from '../course/resolve.js'
import { pruefeLoesbarkeit } from '../course/loesbarkeit.js'
import station1 from '../course/content/station-1.js'
import station2 from '../course/content/station-2.js'
import station3 from '../course/content/station-3.js'
import station4 from '../course/content/station-4.js'
import station5 from '../course/content/station-5.js'
import worksheet1 from '../course/worksheet/station-1.js'
import worksheet4 from '../course/worksheet/station-4.js'

const daten = JSON.parse(readFileSync(new URL('./fixtures/kurs-korpusdaten.json', import.meta.url), 'utf8'))
const corpus = Object.fromEntries(['queryRelation', 'fetchBeleg', 'fetchBelege'].map(name => [name, (...args) => {
  const key = `${name} ${JSON.stringify(args)}`
  if (!(key in daten)) throw new Error(`Nicht eingefroren: ${key} – node scripts/kurs-korpusdaten.mjs ausführen`)
  return daten[key]
}]))
const loese = (item) => resolveItemInteractive(item, { corpus })
const aufgaben = [station1, station2, station3, station4, station5].flatMap(s => s.tasks)
const finde = (id) => aufgaben.find(t => t.id === id)

describe('Kurs – jede Aufgabe ist lösbar', () => {
  it.each(aufgaben.map(t => [t.id, t]))('%s', (_, item) => {
    expect(pruefeLoesbarkeit(loese(item), item)).toEqual([])
  })

  it('auch die Druckfassung löst jede Aufgabe auf', () => {
    for (const item of aufgaben) expect(resolveItem(item, { corpus }).prompt, item.id).not.toMatch(/\{\{/)
  })
})

describe('Prüfung findet die Fehler von früher', () => {
  it('Lösung steht nicht wörtlich in der Tabelle', () => {
    const a = structuredClone(loese(finde('s4-f5-parser-grenze-lk')))
    a.solution.answers.q1 = 'Tisch'
    expect(pruefeLoesbarkeit(a)).toEqual(['q1: Lösung „Tisch“ passt auf 0 Zeilen'])
  })

  it('zwei gleiche Varianten', () => {
    const a = structuredClone(loese(finde('s5-f3-befund-deuten-sek2')))
    a.payload.variants[0].label = a.payload.variants[1].label
    expect(pruefeLoesbarkeit(a)).toContain('Variante „strömend“ doppelt')
  })

  it('Verbform ohne Wortposition („traf“)', () => {
    const a = structuredClone(loese(finde('s1-f2-entscheidung-markieren-seki')))
    a.solution.spans.forEach(s => delete s.tokenRange)
    expect(pruefeLoesbarkeit(a)).toHaveLength(2)
  })
})

describe('Arbeitsblätter zeigen die Zahlen des Korpus', () => {
  const fehler = corpus.queryRelation(finde('s1-f5-fehler-datenblick-sek2').corpusQuery)
  const zeilen = [worksheet1, worksheet4].flatMap(w => Object.values(w.levels)).flatMap(l => l.blocks)
    .filter(b => b.type === 'datablick').flatMap(b => b.rows)

  it.each(zeilen.map(z => [z.verb, z]))('%s', (_, zeile) => {
    const wort = zeile.verb.replace(/er Fehler$/, '')
    const daten = fehler.find(r => r.lemma === wort)
    expect([zeile.frequency, zeile.logDice]).toEqual([fmtFrequency(daten.frequency), fmtLogDice(daten.logDice)])
  })
})

describe('häufig, fest und typisch werden auseinandergehalten', () => {
  it('„strömend“ ist das festeste, „stark“ das häufigste Adjektiv zu „Regen“', () => {
    const { payload, solution } = loese(finde('s5-f3-befund-deuten-sek2'))
    expect(payload.variants.map(v => v.label)).toEqual(['stark', 'strömend'])
    expect(solution.preferred).toEqual(['v2'])
  })

  it('kein Text behauptet mehr, Häufigkeit zähle nicht', () => {
    expect(JSON.stringify(aufgaben)).not.toMatch(/Häufigkeit (lügt|zählt)|sondern wie exklusiv|Sprachgefühl lag daneben/)
  })
})
