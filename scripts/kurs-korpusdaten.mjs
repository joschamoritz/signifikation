/**
 * scripts/kurs-korpusdaten.mjs
 *
 * Löst alle Kurs-Aufgaben der Stationen ①–⑤ gegen die echten Korpus-Datenbanken auf, prüft ihre
 * Lösbarkeit und friert die benutzten Korpusdaten für den Test ein
 * (server/__tests__/fixtures/kurs-korpusdaten.json). Nur lesend auf den Datenbanken.
 *
 *   node scripts/kurs-korpusdaten.mjs              prüfen und einfrieren
 *   node scripts/kurs-korpusdaten.mjs --nur-pruefen   Datei nicht schreiben
 *
 * Nötig nach jeder Änderung an corpusQuery, bindings, belegQuery, kwic oder belegContext.
 */

import { writeFileSync } from 'node:fs'
import '../server/env.js'

const { makeCorpusAdapter } = await import('../server/course/corpusAdapter.js')
const { resolveItemInteractive } = await import('../server/course/resolve.js')
const { pruefeLoesbarkeit } = await import('../server/course/loesbarkeit.js')
const stationen = await Promise.all([1, 2, 3, 4, 5].map(n => import(`../server/course/content/station-${n}.js`)))

const ZIEL = new URL('../server/__tests__/fixtures/kurs-korpusdaten.json', import.meta.url)
const echt = makeCorpusAdapter()
const daten = {}

const aufzeichnen = Object.fromEntries(['queryRelation', 'fetchBeleg', 'fetchBelege'].map(name => [name, (...args) => {
  const key = `${name} ${JSON.stringify(args)}`
  if (!(key in daten)) {
    const wert = echt[name](...args)
    daten[key] = name === 'queryRelation'
      ? wert.map(r => ({ lemma: r.lemma, frequency: r.frequency, logDice: Math.round(r.logDice * 100) / 100 }))
      : wert
  }
  return daten[key]
}]))

let maengel = 0
let anzahl = 0
for (const item of stationen.flatMap(s => s.default.tasks)) {
  anzahl++
  const fehler = pruefeLoesbarkeit(resolveItemInteractive(item, { corpus: aufzeichnen }), item)
  for (const f of fehler) { maengel++; process.stdout.write(`${item.id}: ${f}\n`) }
}
process.stdout.write(`${anzahl} Aufgaben geprüft, ${maengel} Mängel\n`)

if (!process.argv.includes('--nur-pruefen')) {
  const sortiert = Object.fromEntries(Object.entries(daten).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(ZIEL, `${JSON.stringify(sortiert, null, 1)}\n`)
  process.stdout.write(`${Object.keys(daten).length} Abfragen eingefroren\n`)
}
process.exit(maengel ? 1 : 0)
